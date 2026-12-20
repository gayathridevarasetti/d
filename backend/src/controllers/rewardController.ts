import type { Request, Response, NextFunction } from 'express'
import type { RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../config/db.js'
import { AppError } from '../utils/appError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { xpToLevel } from '../utils/dates.js'
import { applyXpTransaction, logActivity } from '../services/xpService.js'

export async function listRewards(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.sub ?? 0
    const [rewards] = await pool.query<RowDataPacket[]>(
      `SELECT r.*, IF(rr.id IS NULL, 0, 1) AS is_redeemed
       FROM rewards r
       LEFT JOIN reward_redemptions rr ON rr.reward_id = r.id AND rr.user_id = ?
       WHERE r.is_active = 1
       ORDER BY r.cost_xp ASC`,
      [userId],
    )
    sendSuccess(res, { rewards })
  } catch (err) {
    next(err)
  }
}

export async function listRedemptions(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT rr.id, rr.reward_id, r.title, r.category, rr.xp_cost, rr.status, rr.redeemed_at
       FROM reward_redemptions rr
       JOIN rewards r ON r.id = rr.reward_id
       WHERE rr.user_id = ?
       ORDER BY rr.redeemed_at DESC`,
      [userId],
    )
    sendSuccess(res, { redemptions: rows })
  } catch (err) {
    next(err)
  }
}

/**
 * Transactional reward redemption:
 * - Reads cost_xp & eligibility strictly from rewards table (never client).
 * - Prevents duplicates via UNIQUE(user_id, reward_id).
 * - Locks xp_balances row via FOR UPDATE and deducts spendable_xp only.
 */
export async function redeemReward(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const { rewardId } = req.params

    const result = await withTransaction(async (conn) => {
      const [rewards] = await conn.query<RowDataPacket[]>(
        'SELECT id, title, cost_xp, min_level, min_streak FROM rewards WHERE id = ? AND is_active = 1 LIMIT 1',
        [rewardId],
      )
      const reward = rewards[0]
      if (!reward) throw new AppError(404, 'Reward not found.', 'REWARD_NOT_FOUND')

      const [existing] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM reward_redemptions WHERE user_id = ? AND reward_id = ? LIMIT 1',
        [userId, rewardId],
      )
      if (existing.length > 0) {
        throw new AppError(409, 'Reward already redeemed.', 'ALREADY_REDEEMED')
      }

      const [userMeta] = await conn.query<RowDataPacket[]>(
        `SELECT p.streak_days, x.lifetime_xp
         FROM user_profiles p
         JOIN xp_balances x ON x.user_id = p.user_id
         WHERE p.user_id = ? LIMIT 1`,
        [userId],
      )
      const meta = userMeta[0]
      const userLevel = xpToLevel(Number(meta?.lifetime_xp ?? 0))
      const userStreak = Number(meta?.streak_days ?? 0)

      if (userLevel < Number(reward.min_level)) {
        throw new AppError(409, `Requires Level ${reward.min_level}.`, 'LEVEL_REQUIREMENT_NOT_MET')
      }
      if (userStreak < Number(reward.min_streak)) {
        throw new AppError(409, `Requires a ${reward.min_streak}-day streak.`, 'STREAK_REQUIREMENT_NOT_MET')
      }

      const balance = await applyXpTransaction(conn, {
        userId,
        amount: -Number(reward.cost_xp),
        transactionType: 'reward_redemption',
        referenceType: 'reward',
        referenceId: reward.id as string,
        description: `Redeemed reward: ${reward.title}`,
        idempotencyKey: `reward:${userId}:${reward.id}`,
      })

      await conn.query(
        'INSERT INTO reward_redemptions (user_id, reward_id, xp_cost, status) VALUES (?, ?, ?, ?)',
        [userId, reward.id, reward.cost_xp, 'Redeemed (Demo)'],
      )

      await logActivity(conn, {
        userId,
        kind: 'reward',
        title: `Redeemed ${reward.title}`,
        detail: 'Demo reward recorded in inventory',
        xpDelta: -Number(reward.cost_xp),
      })

      return { rewardId: reward.id, xpDeducted: Number(reward.cost_xp), balance }
    })

    sendSuccess(res, result, 201)
  } catch (err) {
    next(err)
  }
}
