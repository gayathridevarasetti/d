import type { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { AppError } from '../utils/appError.js'
import { getLocalWeekKey } from '../utils/dates.js'

export type XpTransactionType =
  | 'level_clear'
  | 'star_bonus'
  | 'quest_claim'
  | 'doubt_posted'
  | 'answer_submitted'
  | 'avatar_purchase'
  | 'reward_redemption'
  | 'seed_grant'

export interface XpMutationInput {
  userId: number
  amount: number // positive for grant, negative for spend
  transactionType: XpTransactionType
  description: string
  idempotencyKey: string
  subjectId?: string | null
  referenceType?: string | null
  referenceId?: string | null
}

interface BalanceRow extends RowDataPacket {
  user_id: number
  spendable_xp: number
  lifetime_xp: number
  weekly_xp: number
  weekly_period_key: string
}

/**
 * Transactional, server-authoritative XP ledger helper.
 * Locks the user's xp_balances row with FOR UPDATE and enforces idempotency_key uniqueness.
 */
export async function applyXpTransaction(
  conn: PoolConnection,
  input: XpMutationInput,
): Promise<{ applied: boolean; spendableXp: number; lifetimeXp: number; weeklyXp: number }> {
  const weekKey = getLocalWeekKey()

  // Lock balance row
  const [rows] = await conn.query<BalanceRow[]>(
    'SELECT user_id, spendable_xp, lifetime_xp, weekly_xp, weekly_period_key FROM xp_balances WHERE user_id = ? FOR UPDATE',
    [input.userId],
  )

  if (rows.length === 0) {
    await conn.query(
      'INSERT INTO xp_balances (user_id, spendable_xp, lifetime_xp, weekly_xp, weekly_period_key) VALUES (?, 0, 0, 0, ?)',
      [input.userId, weekKey],
    )
  }

  const current = rows[0] ?? {
    user_id: input.userId,
    spendable_xp: 0,
    lifetime_xp: 0,
    weekly_xp: 0,
    weekly_period_key: weekKey,
  }

  const effectiveWeeklyXp = current.weekly_period_key === weekKey ? current.weekly_xp : 0

  // Prevent duplicate XP grant/spend using idempotency key
  const [existingTx] = await conn.query<RowDataPacket[]>(
    'SELECT id FROM xp_transactions WHERE idempotency_key = ? LIMIT 1',
    [input.idempotencyKey],
  )

  if (existingTx.length > 0) {
    return {
      applied: false,
      spendableXp: current.spendable_xp,
      lifetimeXp: current.lifetime_xp,
      weeklyXp: effectiveWeeklyXp,
    }
  }

  if (input.amount < 0 && current.spendable_xp + input.amount < 0) {
    throw new AppError(409, 'Insufficient spendable XP balance.', 'INSUFFICIENT_XP', {
      required: Math.abs(input.amount),
      available: current.spendable_xp,
    })
  }

  const nextSpendable = current.spendable_xp + input.amount
  const nextLifetime = input.amount > 0 ? current.lifetime_xp + input.amount : current.lifetime_xp
  const nextWeekly = input.amount > 0 ? effectiveWeeklyXp + input.amount : effectiveWeeklyXp

  await conn.query(
    `INSERT INTO xp_transactions
       (user_id, amount, transaction_type, subject_id, reference_type, reference_id, description, idempotency_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.userId,
      input.amount,
      input.transactionType,
      input.subjectId ?? null,
      input.referenceType ?? null,
      input.referenceId ?? null,
      input.description,
      input.idempotencyKey,
    ],
  )

  await conn.query(
    `UPDATE xp_balances
       SET spendable_xp = ?, lifetime_xp = ?, weekly_xp = ?, weekly_period_key = ?
     WHERE user_id = ?`,
    [nextSpendable, nextLifetime, nextWeekly, weekKey, input.userId],
  )

  return {
    applied: true,
    spendableXp: nextSpendable,
    lifetimeXp: nextLifetime,
    weeklyXp: nextWeekly,
  }
}

export async function logActivity(
  conn: PoolConnection,
  entry: {
    userId: number
    kind: 'level' | 'doubt' | 'answer' | 'avatar' | 'profile' | 'quest' | 'squad' | 'reward'
    title: string
    detail?: string
    xpDelta?: number | null
  },
): Promise<void> {
  await conn.query(
    'INSERT INTO activity_logs (user_id, kind, title, detail, xp_delta) VALUES (?, ?, ?, ?, ?)',
    [entry.userId, entry.kind, entry.title, entry.detail ?? '', entry.xpDelta ?? null],
  )
}
