import type { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import type { RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../config/db.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { logActivity } from '../services/xpService.js'

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(120).optional(),
  bio: z.string().max(500).optional(),
  college: z.string().max(160).optional(),
  branch: z.string().max(160).optional(),
  academicYear: z.string().max(64).optional(),
  dailyGoalMinutes: z.number().int().min(5).max(180).optional(),
  learningStyle: z.enum(['Visual & Interactive', 'Problem-first', 'Concise Notes']).optional(),
  notifyStreak: z.boolean().optional(),
  notifyReplies: z.boolean().optional(),
  notifyLeaderboard: z.boolean().optional(),
  notifyBreakPrompt: z.boolean().optional(),
  privacyGlobalLeaderboard: z.boolean().optional(),
  privacyShowCollege: z.boolean().optional(),
  privacyFriendsComparison: z.boolean().optional(),
  selectedSubjects: z.array(z.string().min(1).max(64)).min(1).optional(),
})

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const [profiles] = await pool.query<RowDataPacket[]>(
      `SELECT u.id, u.email, u.username, u.role,
              p.display_name, p.bio, p.college, p.branch, p.academic_year,
              p.selected_avatar_id, p.daily_goal_minutes, p.learning_style,
              p.streak_days, p.notify_streak, p.notify_replies, p.notify_leaderboard,
              p.notify_break_prompt, p.privacy_global_leaderboard, p.privacy_show_college,
              p.privacy_friends_comparison
       FROM users u
       JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ? LIMIT 1`,
      [userId],
    )
    const [subjects] = await pool.query<RowDataPacket[]>(
      'SELECT subject_id FROM user_selected_subjects WHERE user_id = ?',
      [userId],
    )

    sendSuccess(res, {
      profile: profiles[0] ?? null,
      selectedSubjects: subjects.map((s) => s.subject_id),
    })
  } catch (err) {
    next(err)
  }
}

export async function updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const body = updateProfileSchema.parse(req.body)

    await withTransaction(async (conn) => {
      const sets: string[] = []
      const values: unknown[] = []

      const map: [keyof typeof body, string][] = [
        ['displayName', 'display_name'],
        ['bio', 'bio'],
        ['college', 'college'],
        ['branch', 'branch'],
        ['academicYear', 'academic_year'],
        ['dailyGoalMinutes', 'daily_goal_minutes'],
        ['learningStyle', 'learning_style'],
        ['notifyStreak', 'notify_streak'],
        ['notifyReplies', 'notify_replies'],
        ['notifyLeaderboard', 'notify_leaderboard'],
        ['notifyBreakPrompt', 'notify_break_prompt'],
        ['privacyGlobalLeaderboard', 'privacy_global_leaderboard'],
        ['privacyShowCollege', 'privacy_show_college'],
        ['privacyFriendsComparison', 'privacy_friends_comparison'],
      ]

      for (const [k, col] of map) {
        if (body[k] !== undefined) {
          sets.push(`${col} = ?`)
          values.push(typeof body[k] === 'boolean' ? (body[k] ? 1 : 0) : body[k])
        }
      }

      if (sets.length > 0) {
        values.push(userId)
        await conn.query(`UPDATE user_profiles SET ${sets.join(', ')} WHERE user_id = ?`, values)
      }

      if (body.selectedSubjects) {
        await conn.query('DELETE FROM user_selected_subjects WHERE user_id = ?', [userId])
        for (const subjectId of body.selectedSubjects) {
          await conn.query(
            'INSERT IGNORE INTO user_selected_subjects (user_id, subject_id) VALUES (?, ?)',
            [userId, subjectId],
          )
        }
      }

      await logActivity(conn, {
        userId,
        kind: 'profile',
        title: 'Updated profile preferences',
        detail: 'Saved via API',
      })
    })

    sendSuccess(res, { updated: true })
  } catch (err) {
    next(err)
  }
}
