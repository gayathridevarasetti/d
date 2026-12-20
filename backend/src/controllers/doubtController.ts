import type { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../config/db.js'
import { AppError } from '../utils/appError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { sha256 } from '../utils/dates.js'
import { applyXpTransaction, logActivity } from '../services/xpService.js'
import { bumpQuestMetric } from '../services/questTracker.js'
import { buildServerMockExplanation } from '../services/mockExplanation.js'

const createDoubtSchema = z.object({
  subjectId: z.string().min(1).max(64),
  topicId: z.string().min(1).max(64),
  title: z.string().min(5).max(220),
  description: z.string().min(10).max(4000),
  codeSnippet: z.string().max(4000).optional(),
})

const createAnswerSchema = z.object({
  approachLabel: z.string().min(2).max(80).default('Alternative View'),
  content: z.string().min(5).max(4000),
})

const followUpSchema = z.object({
  messageText: z.string().min(2).max(1500),
})

const DOUBT_POST_XP = 15
const ANSWER_XP = 25

export async function listDoubts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filter = String(req.query.filter ?? 'for-you')
    const subjectId = req.query.subjectId ? String(req.query.subjectId) : undefined
    const topicId = req.query.topicId ? String(req.query.topicId) : undefined
    const excludeMine = req.query.excludeMine === 'true'
    const userId = req.user?.sub

    const clauses: string[] = []
    const params: unknown[] = []

    if (excludeMine && userId) {
      clauses.push('d.user_id <> ?')
      params.push(userId)
    }
    if (subjectId) {
      clauses.push('d.subject_id = ?')
      params.push(subjectId)
    }
    if (topicId) {
      clauses.push('d.topic_id = ?')
      params.push(topicId)
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    const having = filter === 'unanswered' ? 'HAVING answer_count = 0' : ''
    const orderBy =
      filter === 'trending'
        ? 'ORDER BY d.trending_score DESC, answer_count DESC, d.created_at DESC'
        : 'ORDER BY d.created_at DESC'

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT d.id, d.user_id, d.subject_id, d.topic_id, d.title, d.description, d.code_snippet,
              d.instant_summary, d.instant_takeaways_json, d.instant_tip, d.trending_score, d.created_at,
              u.username, p.display_name, p.college, p.selected_avatar_id,
              COUNT(DISTINCT a.id) AS answer_count
       FROM doubts d
       JOIN users u ON u.id = d.user_id
       JOIN user_profiles p ON p.user_id = d.user_id
       LEFT JOIN doubt_answers a ON a.doubt_id = d.id
       ${where}
       GROUP BY d.id
       ${having}
       ${orderBy}
       LIMIT 50`,
      params,
    )

    sendSuccess(res, { doubts: rows })
  } catch (err) {
    next(err)
  }
}

export async function createDoubt(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const body = createDoubtSchema.parse(req.body)
    const titleHash = sha256(body.title)

    const result = await withTransaction(async (conn) => {
      const [dup] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM doubts
         WHERE user_id = ? AND subject_id = ? AND topic_id = ? AND normalized_title_hash = ? LIMIT 1`,
        [userId, body.subjectId, body.topicId, titleHash],
      )
      if (dup.length > 0) {
        throw new AppError(409, 'You already submitted this question in this topic.', 'DUPLICATE_DOUBT', {
          existingDoubtId: dup[0].id,
        })
      }

      const mock = buildServerMockExplanation(
        body.title,
        body.description,
        body.subjectId,
        body.topicId,
      )

      const [insertRes] = await conn.query<ResultSetHeader>(
        `INSERT INTO doubts
           (user_id, subject_id, topic_id, title, description, code_snippet,
            instant_summary, instant_takeaways_json, instant_tip, normalized_title_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          body.subjectId,
          body.topicId,
          body.title.trim(),
          body.description.trim(),
          body.codeSnippet?.trim() ?? null,
          mock.summary,
          JSON.stringify(mock.takeaways),
          mock.tip,
          titleHash,
        ],
      )

      const doubtId = insertRes.insertId

      await applyXpTransaction(conn, {
        userId,
        amount: DOUBT_POST_XP,
        transactionType: 'doubt_posted',
        subjectId: body.subjectId,
        referenceType: 'doubt',
        referenceId: String(doubtId),
        description: `Asked doubt: ${body.title.trim()}`,
        idempotencyKey: `doubt:${userId}:${doubtId}`,
      })

      await bumpQuestMetric(conn, userId, 'daily_doubts_asked', 'daily', 1)

      await logActivity(conn, {
        userId,
        kind: 'doubt',
        title: `Asked a doubt in ${body.topicId}`,
        detail: body.title.trim(),
        xpDelta: DOUBT_POST_XP,
      })

      return { id: doubtId, xpAwarded: DOUBT_POST_XP, instantExplanation: mock }
    })

    sendSuccess(res, result, 201)
  } catch (err) {
    next(err)
  }
}

export async function createAnswer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const doubtId = Number(req.params.doubtId)
    if (!Number.isInteger(doubtId) || doubtId <= 0) {
      throw new AppError(400, 'Invalid doubt id.', 'INVALID_ID')
    }
    const body = createAnswerSchema.parse(req.body)

    const result = await withTransaction(async (conn) => {
      const [doubts] = await conn.query<RowDataPacket[]>(
        'SELECT id, user_id, subject_id, topic_id, title FROM doubts WHERE id = ? LIMIT 1',
        [doubtId],
      )
      const doubt = doubts[0]
      if (!doubt) throw new AppError(404, 'Doubt not found.', 'DOUBT_NOT_FOUND')

      const [prevAnswers] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM doubt_answers WHERE doubt_id = ? AND user_id = ? LIMIT 1',
        [doubtId, userId],
      )
      const canAwardXp = Number(doubt.user_id) !== userId && prevAnswers.length === 0

      const [insertRes] = await conn.query<ResultSetHeader>(
        `INSERT INTO doubt_answers (doubt_id, user_id, approach_label, content, xp_awarded)
         VALUES (?, ?, ?, ?, ?)`,
        [doubtId, userId, body.approachLabel, body.content.trim(), canAwardXp ? 1 : 0],
      )

      let xpAwarded = 0
      if (canAwardXp) {
        xpAwarded = ANSWER_XP
        await applyXpTransaction(conn, {
          userId,
          amount: ANSWER_XP,
          transactionType: 'answer_submitted',
          subjectId: doubt.subject_id as string,
          referenceType: 'doubt',
          referenceId: String(doubtId),
          description: `Answered peer doubt: ${doubt.title}`,
          idempotencyKey: `answer:${userId}:${doubtId}`,
        })
        await bumpQuestMetric(conn, userId, 'daily_answers_submitted', 'daily', 1)
        await bumpQuestMetric(conn, userId, 'weekly_answers_submitted', 'weekly', 1)
      }

      await logActivity(conn, {
        userId,
        kind: 'answer',
        title: `Shared a solution in ${doubt.topic_id}`,
        detail: doubt.title as string,
        xpDelta: xpAwarded > 0 ? xpAwarded : null,
      })

      return { id: insertRes.insertId, xpAwarded }
    })

    sendSuccess(res, result, 201)
  } catch (err) {
    next(err)
  }
}

export async function addFollowUp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const doubtId = Number(req.params.doubtId)
    const { messageText } = followUpSchema.parse(req.body)

    const result = await withTransaction(async (conn) => {
      const [doubtRows] = await conn.query<RowDataPacket[]>(
        'SELECT subject_id, topic_id, title FROM doubts WHERE id = ? LIMIT 1',
        [doubtId],
      )
      if (doubtRows.length === 0) throw new AppError(404, 'Doubt not found.', 'DOUBT_NOT_FOUND')

      const [studentInsert] = await conn.query<ResultSetHeader>(
        'INSERT INTO doubt_follow_ups (doubt_id, user_id, role, message_text) VALUES (?, ?, ?, ?)',
        [doubtId, userId, 'student', messageText.trim()],
      )

      const mockText = `[Demo Mock Follow-up] In ${doubtRows[0].topic_id}, trace a small 4-element input against "${messageText.trim()}" to verify how your invariant updates.`
      const [replyInsert] = await conn.query<ResultSetHeader>(
        'INSERT INTO doubt_follow_ups (doubt_id, user_id, role, message_text) VALUES (?, ?, ?, ?)',
        [doubtId, userId, 'instant', mockText],
      )

      return {
        studentMessage: { id: studentInsert.insertId, role: 'student', messageText: messageText.trim() },
        replyMessage: { id: replyInsert.insertId, role: 'instant', messageText: mockText },
      }
    })

    sendSuccess(res, result, 201)
  } catch (err) {
    next(err)
  }
}

export async function toggleHelpful(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const answerId = Number(req.params.answerId)

    const result = await withTransaction(async (conn) => {
      const [existing] = await conn.query<RowDataPacket[]>(
        'SELECT 1 FROM answer_helpful_votes WHERE user_id = ? AND answer_id = ? LIMIT 1',
        [userId, answerId],
      )

      if (existing.length > 0) {
        await conn.query('DELETE FROM answer_helpful_votes WHERE user_id = ? AND answer_id = ?', [
          userId,
          answerId,
        ])
        await conn.query(
          'UPDATE doubt_answers SET helpful_count = GREATEST(0, helpful_count - 1) WHERE id = ?',
          [answerId],
        )
        return { helpful: false }
      }

      await conn.query('INSERT INTO answer_helpful_votes (user_id, answer_id) VALUES (?, ?)', [
        userId,
        answerId,
      ])
      await conn.query(
        'UPDATE doubt_answers SET helpful_count = helpful_count + 1 WHERE id = ?',
        [answerId],
      )
      await bumpQuestMetric(conn, userId, 'weekly_helpful_given', 'weekly', 1)
      return { helpful: true }
    })

    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}

export async function toggleSaveAnswer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const answerId = Number(req.params.answerId)

    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT 1 FROM saved_answers WHERE user_id = ? AND answer_id = ? LIMIT 1',
      [userId, answerId],
    )

    if (existing.length > 0) {
      await pool.query('DELETE FROM saved_answers WHERE user_id = ? AND answer_id = ?', [
        userId,
        answerId,
      ])
      sendSuccess(res, { saved: false })
      return
    }

    await pool.query('INSERT INTO saved_answers (user_id, answer_id) VALUES (?, ?)', [
      userId,
      answerId,
    ])
    sendSuccess(res, { saved: true })
  } catch (err) {
    next(err)
  }
}
