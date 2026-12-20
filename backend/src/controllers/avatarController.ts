import type { Request, Response, NextFunction } from 'express'
import type { RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../config/db.js'
import { AppError } from '../utils/appError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { applyXpTransaction, logActivity } from '../services/xpService.js'

export async function listAvatars(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.sub ?? 0
    const [avatars] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, IF(ua.id IS NULL, 0, 1) AS owned
       FROM avatars a
       LEFT JOIN user_avatars ua ON ua.avatar_id = a.id AND ua.user_id = ?
       ORDER BY a.price_xp ASC`,
      [userId],
    )
    sendSuccess(res, { avatars })
  } catch (err) {
    next(err)
  }
}

export async function purchaseAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const { avatarId } = req.params

    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.query<RowDataPacket[]>(
        'SELECT id, name, price_xp FROM avatars WHERE id = ? LIMIT 1',
        [avatarId],
      )
      const avatar = rows[0]
      if (!avatar) throw new AppError(404, 'Avatar not found.', 'AVATAR_NOT_FOUND')

      const [owned] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM user_avatars WHERE user_id = ? AND avatar_id = ? LIMIT 1',
        [userId, avatarId],
      )
      if (owned.length > 0) {
        throw new AppError(409, 'Avatar already owned.', 'ALREADY_OWNED')
      }

      const balance = await applyXpTransaction(conn, {
        userId,
        amount: -Number(avatar.price_xp),
        transactionType: 'avatar_purchase',
        referenceType: 'avatar',
        referenceId: avatar.id as string,
        description: `Purchased avatar: ${avatar.name}`,
        idempotencyKey: `avatar:${userId}:${avatar.id}`,
      })

      await conn.query(
        'INSERT INTO user_avatars (user_id, avatar_id, acquired_via) VALUES (?, ?, ?)',
        [userId, avatar.id, 'xp_shop'],
      )
      await conn.query('UPDATE user_profiles SET selected_avatar_id = ? WHERE user_id = ?', [
        avatar.id,
        userId,
      ])

      await logActivity(conn, {
        userId,
        kind: 'avatar',
        title: `Unlocked ${avatar.name} avatar`,
        detail: 'Purchased from XP Shop',
        xpDelta: -Number(avatar.price_xp),
      })

      return { avatarId: avatar.id, balance }
    })

    sendSuccess(res, result, 201)
  } catch (err) {
    next(err)
  }
}

export async function selectAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const { avatarId } = req.params

    const [owned] = await pool.query<RowDataPacket[]>(
      'SELECT 1 FROM user_avatars WHERE user_id = ? AND avatar_id = ? LIMIT 1',
      [userId, avatarId],
    )
    if (owned.length === 0) {
      throw new AppError(403, 'You must own this avatar before equipping it.', 'NOT_OWNED')
    }

    await pool.query('UPDATE user_profiles SET selected_avatar_id = ? WHERE user_id = ?', [
      avatarId,
      userId,
    ])
    sendSuccess(res, { selectedAvatarId: avatarId })
  } catch (err) {
    next(err)
  }
}
