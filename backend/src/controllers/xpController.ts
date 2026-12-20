import type { Request, Response, NextFunction } from 'express'
import type { RowDataPacket } from 'mysql2/promise'
import { pool } from '../config/db.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { xpToLevel } from '../utils/dates.js'

export async function getXpBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT spendable_xp, lifetime_xp, weekly_xp, weekly_period_key FROM xp_balances WHERE user_id = ? LIMIT 1',
      [userId],
    )
    const row = rows[0] ?? { spendable_xp: 0, lifetime_xp: 0, weekly_xp: 0, weekly_period_key: '' }
    sendSuccess(res, {
      ...row,
      level: xpToLevel(Number(row.lifetime_xp)),
    })
  } catch (err) {
    next(err)
  }
}

export async function getXpTransactions(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 25)))
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, amount, transaction_type, subject_id, reference_type, reference_id, description, created_at
       FROM xp_transactions
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [userId, limit],
    )
    sendSuccess(res, { transactions: rows })
  } catch (err) {
    next(err)
  }
}

export async function getLeaderboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const mode = String(req.query.mode ?? 'global')
    const subjectId = req.query.subjectId ? String(req.query.subjectId) : 'dsa'
    const userId = req.user?.sub

    if (mode === 'subject') {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT u.id, u.username, p.display_name, p.college, p.selected_avatar_id,
                x.lifetime_xp, x.weekly_xp,
                COALESCE(SUM(IF(t.subject_id = ? AND t.amount > 0, t.amount, 0)), 0) AS subject_xp
         FROM users u
         JOIN user_profiles p ON p.user_id = u.id
         JOIN xp_balances x ON x.user_id = u.id
         LEFT JOIN xp_transactions t ON t.user_id = u.id
         WHERE p.privacy_global_leaderboard = 1
         GROUP BY u.id
         ORDER BY subject_xp DESC, x.lifetime_xp DESC
         LIMIT 50`,
        [subjectId],
      )
      sendSuccess(res, { mode, subjectId, leaderboard: rows })
      return
    }

    let orderColumn = 'x.lifetime_xp'
    if (mode === 'weekly') orderColumn = 'x.weekly_xp'

    let whereClause = 'WHERE p.privacy_global_leaderboard = 1'
    const params: unknown[] = []

    if (mode === 'college' && userId) {
      whereClause =
        'WHERE p.college = (SELECT college FROM user_profiles WHERE user_id = ? LIMIT 1)'
      params.push(userId)
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.id, u.username, p.display_name, p.college, p.selected_avatar_id,
              x.lifetime_xp, x.weekly_xp
       FROM users u
       JOIN user_profiles p ON p.user_id = u.id
       JOIN xp_balances x ON x.user_id = u.id
       ${whereClause}
       ORDER BY ${orderColumn} DESC
       LIMIT 50`,
      params,
    )

    sendSuccess(res, { mode, leaderboard: rows })
  } catch (err) {
    next(err)
  }
}
