import type { Request, Response, NextFunction } from 'express'
import type { RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../config/db.js'
import { AppError } from '../utils/appError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { getLocalDateKey, getLocalWeekKey } from '../utils/dates.js'
import { applyXpTransaction, logActivity } from '../services/xpService.js'

export async function listQuests(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const todayKey = getLocalDateKey()
    const weekKey = getLocalWeekKey()

    const [quests] = await pool.query<RowDataPacket[]>(
      `SELECT q.id, q.category, q.title, q.description, q.xp_reward, q.target_value,
              q.metric_key, q.tone, q.icon_name, q.clue,
              COALESCE(p.progress_value, 0) AS progress_value,
              COALESCE(p.is_revealed, IF(q.category = 'mystery', 0, 1)) AS is_revealed,
              IF(c.id IS NULL, 0, 1) AS is_claimed
       FROM quests q
       LEFT JOIN user_quest_progress p
         ON p.quest_id = q.id AND p.user_id = ? AND p.period_key = IF(q.category = 'weekly', ?, ?)
       LEFT JOIN quest_claims c
         ON c.quest_id = q.id AND c.user_id = ? AND c.period_key = IF(q.category = 'weekly', ?, ?)
       WHERE q.is_active = 1
       ORDER BY q.category ASC, q.id ASC`,
      [userId, weekKey, todayKey, userId, weekKey, todayKey],
    )

    sendSuccess(res, { todayKey, weekKey, quests })
  } catch (err) {
    next(err)
  }
}

export async function claimQuest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const { questId } = req.params

    const result = await withTransaction(async (conn) => {
      const [qRows] = await conn.query<RowDataPacket[]>(
        'SELECT id, category, title, xp_reward, target_value FROM quests WHERE id = ? AND is_active = 1 LIMIT 1',
        [questId],
      )
      const quest = qRows[0]
      if (!quest) throw new AppError(404, 'Quest not found.', 'QUEST_NOT_FOUND')

      const periodKey = quest.category === 'weekly' ? getLocalWeekKey() : getLocalDateKey()

      const [existingClaim] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM quest_claims WHERE user_id = ? AND quest_id = ? AND period_key = ? LIMIT 1',
        [userId, questId, periodKey],
      )
      if (existingClaim.length > 0) {
        throw new AppError(409, 'Quest reward already claimed for this period.', 'ALREADY_CLAIMED')
      }

      const [progRows] = await conn.query<RowDataPacket[]>(
        'SELECT progress_value, is_revealed FROM user_quest_progress WHERE user_id = ? AND quest_id = ? AND period_key = ? LIMIT 1',
        [userId, questId, periodKey],
      )
      const prog = progRows[0]
      if (quest.category === 'mystery' && (!prog || !prog.is_revealed)) {
        throw new AppError(409, 'Reveal the mystery quest before claiming.', 'MYSTERY_SEALED')
      }
      if (!prog || Number(prog.progress_value) < Number(quest.target_value)) {
        throw new AppError(409, 'Quest objective not yet completed.', 'QUEST_INCOMPLETE')
      }

      await conn.query(
        'INSERT INTO quest_claims (user_id, quest_id, period_key, xp_awarded) VALUES (?, ?, ?, ?)',
        [userId, questId, periodKey, quest.xp_reward],
      )

      const balance = await applyXpTransaction(conn, {
        userId,
        amount: Number(quest.xp_reward),
        transactionType: 'quest_claim',
        referenceType: 'quest',
        referenceId: `${questId}:${periodKey}`,
        description: `Claimed quest: ${quest.title}`,
        idempotencyKey: `quest:${userId}:${questId}:${periodKey}`,
      })

      await logActivity(conn, {
        userId,
        kind: 'quest',
        title: `Claimed quest: ${quest.title}`,
        detail: `Period ${periodKey}`,
        xpDelta: Number(quest.xp_reward),
      })

      return { xpAwarded: Number(quest.xp_reward), balance }
    })

    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}

import { bumpQuestMetric } from '../services/questTracker.js'

export async function recordConceptRevision(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.sub
    await withTransaction(async (conn) => {
      await bumpQuestMetric(conn, userId, 'daily_concepts_revised', 'daily', 1)
    })
    sendSuccess(res, { recorded: true })
  } catch (err) {
    next(err)
  }
}

export async function revealMystery(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const { questId } = req.params
    const periodKey = getLocalDateKey()

    await pool.query(
      `INSERT INTO user_quest_progress (user_id, quest_id, period_key, progress_value, is_revealed)
       VALUES (?, ?, ?, 0, 1)
       ON DUPLICATE KEY UPDATE is_revealed = 1`,
      [userId, questId, periodKey],
    )

    sendSuccess(res, { questId, periodKey, isRevealed: true })
  } catch (err) {
    next(err)
  }
}
