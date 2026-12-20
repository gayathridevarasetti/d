import type { Request, Response, NextFunction } from 'express'
import type { RowDataPacket } from 'mysql2/promise'
import { pool } from '../config/db.js'
import { sendSuccess } from '../utils/apiResponse.js'

export async function listActivity(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 25)))
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, kind, title, detail, xp_delta, created_at
       FROM activity_logs
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [userId, limit],
    )
    sendSuccess(res, { activity: rows })
  } catch (err) {
    next(err)
  }
}
