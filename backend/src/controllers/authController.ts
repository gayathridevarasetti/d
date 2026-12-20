import type { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../config/db.js'
import { AppError } from '../utils/appError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { comparePassword, hashPassword } from '../utils/password.js'
import { clearAuthCookie, setAuthCookie, signSessionToken } from '../utils/jwt.js'
import { getLocalWeekKey } from '../utils/dates.js'

const registerSchema = z.object({
  email: z.string().email().max(191),
  username: z.string().min(3).max(40).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(8).max(128),
  displayName: z.string().min(2).max(120),
  college: z.string().max(160).optional(),
  branch: z.string().max(160).optional(),
  academicYear: z.string().max(64).optional(),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = registerSchema.parse(req.body)
    const passwordHash = await hashPassword(data.password)

    const user = await withTransaction(async (conn) => {
      const [existing] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1',
        [data.email.toLowerCase(), data.username.toLowerCase()],
      )
      if (existing.length > 0) {
        throw new AppError(409, 'Email or username is already registered.', 'USER_EXISTS')
      }

      const [insertRes] = await conn.query<ResultSetHeader>(
        'INSERT INTO users (email, username, password_hash, role) VALUES (?, ?, ?, ?)',
        [data.email.toLowerCase(), data.username.toLowerCase(), passwordHash, 'student'],
      )
      const userId = insertRes.insertId

      await conn.query(
        `INSERT INTO user_profiles
           (user_id, display_name, college, branch, academic_year, selected_avatar_id)
         VALUES (?, ?, ?, ?, ?, 'orbit-spark')`,
        [
          userId,
          data.displayName.trim(),
          data.college?.trim() ?? '',
          data.branch?.trim() ?? '',
          data.academicYear?.trim() ?? '',
        ],
      )

      await conn.query(
        `INSERT INTO user_avatars (user_id, avatar_id, acquired_via)
         VALUES (?, 'orbit-spark', 'starter'), (?, 'prism-node', 'starter')`,
        [userId, userId],
      )

      await conn.query(
        `INSERT INTO xp_balances (user_id, spendable_xp, lifetime_xp, weekly_xp, weekly_period_key)
         VALUES (?, 0, 0, 0, ?)`,
        [userId, getLocalWeekKey()],
      )

      return {
        id: userId,
        email: data.email.toLowerCase(),
        username: data.username.toLowerCase(),
        role: 'student' as const,
        displayName: data.displayName.trim(),
      }
    })

    const token = signSessionToken({ sub: user.id, username: user.username, role: user.role })
    setAuthCookie(res, token)
    sendSuccess(res, { user }, 201)
  } catch (err) {
    next(err)
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = loginSchema.parse(req.body)
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.id, u.email, u.username, u.password_hash, u.role, p.display_name, p.selected_avatar_id
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.email = ?
       LIMIT 1`,
      [data.email.toLowerCase()],
    )

    const row = rows[0]
    if (!row) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')
    }

    const match = await comparePassword(data.password, row.password_hash as string)
    if (!match) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')
    }

    const token = signSessionToken({
      sub: Number(row.id),
      username: row.username as string,
      role: row.role as 'student' | 'admin',
    })
    setAuthCookie(res, token)

    // Explicitly exclude password_hash from response!
    sendSuccess(res, {
      user: {
        id: Number(row.id),
        email: row.email,
        username: row.username,
        role: row.role,
        displayName: row.display_name,
        selectedAvatarId: row.selected_avatar_id,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearAuthCookie(res)
  sendSuccess(res, { loggedOut: true })
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.id, u.email, u.username, u.role,
              p.display_name, p.bio, p.college, p.branch, p.academic_year,
              p.selected_avatar_id, p.streak_days,
              x.spendable_xp, x.lifetime_xp, x.weekly_xp
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       LEFT JOIN xp_balances x ON x.user_id = u.id
       WHERE u.id = ?
       LIMIT 1`,
      [userId],
    )

    const row = rows[0]
    if (!row) {
      throw new AppError(404, 'User not found.', 'USER_NOT_FOUND')
    }

    sendSuccess(res, { user: row })
  } catch (err) {
    next(err)
  }
}
