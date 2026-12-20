import type { Request, Response, NextFunction } from 'express'
import type { RowDataPacket } from 'mysql2/promise'
import { pool } from '../config/db.js'
import { sendSuccess } from '../utils/apiResponse.js'

export async function getSkillPassport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub

    const [skills] = await pool.query<RowDataPacket[]>(
      `SELECT s.id AS subject_id, s.name AS subject_name,
              t.id AS topic_id, t.name AS topic_name,
              COUNT(l.id) AS total_levels,
              SUM(COALESCE(p.completed, 0)) AS completed_levels,
              SUM(COALESCE(p.best_stars, 0)) AS earned_stars
       FROM subjects s
       JOIN topics t ON t.subject_id = s.id
       LEFT JOIN learning_levels l ON l.subject_id = t.subject_id AND l.topic_id = t.id
       LEFT JOIN user_level_progress p ON p.level_id = l.id AND p.user_id = ?
       GROUP BY s.id, t.id
       ORDER BY s.sort_order ASC, t.sort_order ASC`,
      [userId],
    )

    const [achievements] = await pool.query<RowDataPacket[]>(
      `SELECT a.id, a.title, a.description, a.tone, ua.unlocked_at
       FROM achievements a
       LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?`,
      [userId],
    )

    sendSuccess(res, { skills, achievements })
  } catch (err) {
    next(err)
  }
}
