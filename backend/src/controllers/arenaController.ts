import type { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import type { RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../config/db.js'
import { AppError } from '../utils/appError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { applyXpTransaction, logActivity } from '../services/xpService.js'
import { bumpQuestMetric } from '../services/questTracker.js'

const submitQuizSchema = z.object({
  answers: z.array(z.number().int().min(0).max(10)).min(1),
})

const STAR_BONUS_XP = 20

export async function listSubjects(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, name, short_name, description, tone, icon_name FROM subjects ORDER BY sort_order ASC',
    )
    sendSuccess(res, { subjects: rows })
  } catch (err) {
    next(err)
  }
}

export async function listTopics(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { subjectId } = req.params
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.id, t.subject_id, t.name, t.tagline, t.tone, t.icon_name,
              COUNT(l.id) AS level_count
       FROM topics t
       LEFT JOIN learning_levels l ON l.subject_id = t.subject_id AND l.topic_id = t.id
       WHERE t.subject_id = ?
       GROUP BY t.subject_id, t.id
       ORDER BY t.sort_order ASC`,
      [subjectId],
    )
    sendSuccess(res, { topics: rows })
  } catch (err) {
    next(err)
  }
}

export async function listLevels(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { subjectId, topicId } = req.params
    const userId = req.user?.sub

    const [levels] = await pool.query<RowDataPacket[]>(
      `SELECT l.id, l.level_slug, l.level_number, l.title, l.subtitle, l.xp_reward,
              l.estimated_minutes, l.concept_intro, l.key_points_json, l.code_snippet,
              COALESCE(p.completed, 0) AS completed,
              COALESCE(p.best_stars, 0) AS best_stars,
              COALESCE(p.best_score, 0) AS best_score
       FROM learning_levels l
       LEFT JOIN user_level_progress p ON p.level_id = l.id AND p.user_id = ?
       WHERE l.subject_id = ? AND l.topic_id = ?
       ORDER BY l.level_number ASC`,
      [userId ?? 0, subjectId, topicId],
    )

    sendSuccess(res, { levels })
  } catch (err) {
    next(err)
  }
}

export async function getLevelDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const levelId = Number(req.params.levelId)
    if (!Number.isInteger(levelId) || levelId <= 0) {
      throw new AppError(400, 'Invalid level id.', 'INVALID_ID')
    }

    const [levels] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM learning_levels WHERE id = ? LIMIT 1',
      [levelId],
    )
    if (levels.length === 0) {
      throw new AppError(404, 'Level not found.', 'LEVEL_NOT_FOUND')
    }

    // Never leak correct_index before the user submits the quiz!
    const [questions] = await pool.query<RowDataPacket[]>(
      'SELECT id, prompt, options_json, sort_order FROM quiz_questions WHERE level_id = ? ORDER BY sort_order ASC',
      [levelId],
    )

    sendSuccess(res, { level: levels[0], questions })
  } catch (err) {
    next(err)
  }
}

/**
 * Server-authoritative quiz grading & XP award inside a MySQL transaction.
 * Client CANNOT send xpAmount or score — everything is graded against quiz_questions!
 */
export async function submitLevelAttempt(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const levelId = Number(req.params.levelId)
    if (!Number.isInteger(levelId) || levelId <= 0) {
      throw new AppError(400, 'Invalid level id.', 'INVALID_ID')
    }
    const { answers } = submitQuizSchema.parse(req.body)

    const outcome = await withTransaction(async (conn) => {
      const [levels] = await conn.query<RowDataPacket[]>(
        'SELECT id, subject_id, topic_id, level_number, title, xp_reward FROM learning_levels WHERE id = ? LIMIT 1',
        [levelId],
      )
      const level = levels[0]
      if (!level) throw new AppError(404, 'Level not found.', 'LEVEL_NOT_FOUND')

      const [questions] = await conn.query<RowDataPacket[]>(
        'SELECT id, correct_index, explanation FROM quiz_questions WHERE level_id = ? ORDER BY sort_order ASC',
        [levelId],
      )
      if (questions.length === 0) {
        throw new AppError(409, 'Level has no questions configured.', 'NO_QUESTIONS')
      }
      if (answers.length !== questions.length) {
        throw new AppError(400, `Expected ${questions.length} answers.`, 'INVALID_ANSWER_COUNT')
      }

      // Compute score strictly server-side
      let score = 0
      const feedback = questions.map((q, idx) => {
        const isCorrect = answers[idx] === Number(q.correct_index)
        if (isCorrect) score += 1
        return {
          questionId: q.id,
          correctIndex: Number(q.correct_index),
          isCorrect,
          explanation: q.explanation,
        }
      })

      const ratio = score / questions.length
      const stars = ratio >= 1 ? 3 : ratio >= 0.5 ? 2 : 1

      const [prevRows] = await conn.query<RowDataPacket[]>(
        'SELECT completed, best_stars, best_score FROM user_level_progress WHERE user_id = ? AND level_id = ? FOR UPDATE',
        [userId, levelId],
      )

      const prev = prevRows[0]
      const isFirstClear = !prev || !prev.completed
      const prevStars = prev ? Number(prev.best_stars) : 0
      const starDelta = Math.max(0, stars - prevStars)
      const serverXpAward =
        (isFirstClear ? Number(level.xp_reward) : 0) + starDelta * STAR_BONUS_XP

      await conn.query(
        `INSERT INTO user_level_progress (user_id, level_id, completed, best_stars, best_score, total_questions, first_completed_at)
         VALUES (?, ?, 1, ?, ?, ?, CURRENT_TIMESTAMP)
         ON DUPLICATE KEY UPDATE
           completed = 1,
           best_stars = GREATEST(best_stars, VALUES(best_stars)),
           best_score = GREATEST(best_score, VALUES(best_score)),
           total_questions = VALUES(total_questions)`,
        [userId, levelId, stars, score, questions.length],
      )

      await conn.query(
        `INSERT INTO quiz_attempts (user_id, level_id, score, total_questions, stars_earned, xp_awarded, answers_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, levelId, score, questions.length, stars, serverXpAward, JSON.stringify(answers)],
      )

      if (serverXpAward > 0) {
        await applyXpTransaction(conn, {
          userId,
          amount: serverXpAward,
          transactionType: isFirstClear ? 'level_clear' : 'star_bonus',
          subjectId: level.subject_id as string,
          referenceType: 'learning_level',
          referenceId: String(levelId),
          description: isFirstClear
            ? `Completed ${level.title}`
            : `Star upgrade on ${level.title}`,
          idempotencyKey: `lvl:${userId}:${levelId}:stars:${stars}`,
        })
      }

      if (isFirstClear) {
        await bumpQuestMetric(conn, userId, 'daily_levels_completed', 'daily', 1)
        await bumpQuestMetric(conn, userId, 'weekly_levels_completed', 'weekly', 1)
      }
      await bumpQuestMetric(conn, userId, 'daily_quizzes_attempted', 'daily', 1)
      if (score === questions.length) {
        await bumpQuestMetric(conn, userId, 'mystery_perfect_quiz', 'daily', 1)
      }

      await logActivity(conn, {
        userId,
        kind: 'level',
        title: `Completed Level ${level.level_number}: ${level.title}`,
        detail: `${score}/${questions.length} correct (${stars} star${stars === 1 ? '' : 's'})`,
        xpDelta: serverXpAward > 0 ? serverXpAward : null,
      })

      return { score, totalQuestions: questions.length, stars, xpAwarded: serverXpAward, feedback }
    })

    sendSuccess(res, outcome, 200)
  } catch (err) {
    next(err)
  }
}
