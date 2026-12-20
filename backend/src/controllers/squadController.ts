import type { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../config/db.js'
import { AppError } from '../utils/appError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { logActivity } from '../services/xpService.js'

const createSquadSchema = z.object({
  name: z.string().min(3).max(120),
  description: z.string().min(5).max(400),
  avatarId: z.string().min(1).max(64).default('orbit-spark'),
  subjectIds: z.array(z.string().min(1).max(64)).min(1),
  weeklyGoalXp: z.number().int().min(200).max(50000).default(1200),
})

const goalSchema = z.object({
  weeklyGoalXp: z.number().int().min(200).max(50000),
})

const messageSchema = z.object({
  messageText: z.string().min(1).max(800),
})

export async function listSquads(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.sub ?? 0
    const [squads] = await pool.query<RowDataPacket[]>(
      `SELECT s.id, s.name, s.description, s.avatar_id, s.tone, s.weekly_goal_xp, s.created_at,
              COUNT(DISTINCT m.user_id) AS member_count,
              COALESCE(SUM(m.weekly_xp_contribution), 0) AS team_weekly_xp,
              MAX(IF(m.user_id = ?, 1, 0)) AS is_joined
       FROM squads s
       LEFT JOIN squad_members m ON m.squad_id = s.id
       GROUP BY s.id
       ORDER BY s.created_at DESC`,
      [userId],
    )
    sendSuccess(res, { squads })
  } catch (err) {
    next(err)
  }
}

export async function createSquad(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const body = createSquadSchema.parse(req.body)

    const squadId = await withTransaction(async (conn) => {
      const [insertRes] = await conn.query<ResultSetHeader>(
        `INSERT INTO squads (name, description, avatar_id, weekly_goal_xp, created_by_user_id)
         VALUES (?, ?, ?, ?, ?)`,
        [body.name.trim(), body.description.trim(), body.avatarId, body.weeklyGoalXp, userId],
      )
      const id = insertRes.insertId

      for (const sid of body.subjectIds) {
        await conn.query('INSERT IGNORE INTO squad_subjects (squad_id, subject_id) VALUES (?, ?)', [
          id,
          sid,
        ])
      }

      await conn.query(
        'INSERT INTO squad_members (squad_id, user_id, role, weekly_xp_contribution) VALUES (?, ?, ?, 0)',
        [id, userId, 'Leader'],
      )

      await logActivity(conn, {
        userId,
        kind: 'squad',
        title: `Created squad "${body.name.trim()}"`,
        detail: `Weekly goal: ${body.weeklyGoalXp} XP`,
      })

      return id
    })

    sendSuccess(res, { id: squadId }, 201)
  } catch (err) {
    next(err)
  }
}

export async function joinSquad(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const squadId = Number(req.params.squadId)

    await withTransaction(async (conn) => {
      const [squads] = await conn.query<RowDataPacket[]>('SELECT id, name FROM squads WHERE id = ? LIMIT 1', [squadId])
      if (squads.length === 0) throw new AppError(404, 'Squad not found.', 'SQUAD_NOT_FOUND')

      await conn.query(
        'INSERT IGNORE INTO squad_members (squad_id, user_id, role, weekly_xp_contribution) VALUES (?, ?, ?, 0)',
        [squadId, userId, 'Member'],
      )

      await conn.query(
        `UPDATE squad_invitations
         SET status = 'accepted', responded_at = CURRENT_TIMESTAMP
         WHERE squad_id = ? AND invited_user_id = ? AND status = 'pending'`,
        [squadId, userId],
      )

      await logActivity(conn, {
        userId,
        kind: 'squad',
        title: `Joined squad "${squads[0].name}"`,
      })
    })

    sendSuccess(res, { joined: true, squadId })
  } catch (err) {
    next(err)
  }
}

export async function leaveSquad(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const squadId = Number(req.params.squadId)

    await pool.query('DELETE FROM squad_members WHERE squad_id = ? AND user_id = ?', [
      squadId,
      userId,
    ])
    sendSuccess(res, { left: true, squadId })
  } catch (err) {
    next(err)
  }
}

export async function updateGoal(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const squadId = Number(req.params.squadId)
    const { weeklyGoalXp } = goalSchema.parse(req.body)

    const [membership] = await pool.query<RowDataPacket[]>(
      'SELECT role FROM squad_members WHERE squad_id = ? AND user_id = ? LIMIT 1',
      [squadId, userId],
    )
    if (membership.length === 0) {
      throw new AppError(403, 'Only squad members can update the weekly goal.', 'NOT_MEMBER')
    }

    await pool.query('UPDATE squads SET weekly_goal_xp = ? WHERE id = ?', [weeklyGoalXp, squadId])
    sendSuccess(res, { squadId, weeklyGoalXp })
  } catch (err) {
    next(err)
  }
}

export async function respondInvitation(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.sub
    const invitationId = Number(req.params.invitationId)
    const { accept } = z.object({ accept: z.boolean() }).parse(req.body)

    await withTransaction(async (conn) => {
      const [rows] = await conn.query<RowDataPacket[]>(
        'SELECT id, squad_id, status FROM squad_invitations WHERE id = ? AND invited_user_id = ? LIMIT 1',
        [invitationId, userId],
      )
      const invite = rows[0]
      if (!invite) throw new AppError(404, 'Invitation not found.', 'INVITE_NOT_FOUND')
      if (invite.status !== 'pending') {
        throw new AppError(409, 'Invitation already responded to.', 'ALREADY_RESPONDED')
      }

      const nextStatus = accept ? 'accepted' : 'declined'
      await conn.query(
        'UPDATE squad_invitations SET status = ?, responded_at = CURRENT_TIMESTAMP WHERE id = ?',
        [nextStatus, invitationId],
      )

      if (accept) {
        await conn.query(
          'INSERT IGNORE INTO squad_members (squad_id, user_id, role, weekly_xp_contribution) VALUES (?, ?, ?, 0)',
          [invite.squad_id, userId, 'Member'],
        )
      }
    })

    sendSuccess(res, { invitationId, status: accept ? 'accepted' : 'declined' })
  } catch (err) {
    next(err)
  }
}

export async function postMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const squadId = Number(req.params.squadId)
    const { messageText } = messageSchema.parse(req.body)

    const [membership] = await pool.query<RowDataPacket[]>(
      'SELECT 1 FROM squad_members WHERE squad_id = ? AND user_id = ? LIMIT 1',
      [squadId, userId],
    )
    if (membership.length === 0) {
      throw new AppError(403, 'Join this squad before posting messages.', 'NOT_MEMBER')
    }

    const [insertRes] = await pool.query<ResultSetHeader>(
      'INSERT INTO squad_messages (squad_id, user_id, kind, message_text) VALUES (?, ?, ?, ?)',
      [squadId, userId, 'chat', messageText.trim()],
    )
    sendSuccess(res, { id: insertRes.insertId, messageText: messageText.trim() }, 201)
  } catch (err) {
    next(err)
  }
}
