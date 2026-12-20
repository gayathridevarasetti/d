import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../src/config/db.js'
import { DSA_CURRICULUM } from './curriculum/dsaTopics.js'
import { SYSTEMS_CURRICULUM } from './curriculum/systemsTopics.js'
import { CORE_APPLIED_CURRICULUM } from './curriculum/coreAndAppliedTopics.js'
import type { SeedTopicBundle } from './curriculum/types.js'

const ALL_MISSING_TOPICS: SeedTopicBundle[] = [
  ...DSA_CURRICULUM,
  ...SYSTEMS_CURRICULUM,
  ...CORE_APPLIED_CURRICULUM,
]

/**
 * Idempotent curriculum seeder:
 * - Ensures all 31 advertised topics exist in `topics` (preserving existing DSA->Arrays rows & IDs!).
 * - Seeds 10 unique, progressive engineering levels & quiz questions for all 30 non-Arrays topics.
 * - Safe to run repeatedly: zero duplicate subjects, topics, levels, or questions.
 * - Never deletes or overwrites user progress, XP, doubts, or demo accounts.
 */
async function seedCurriculum() {
  let topicsUpserted = 0
  let levelsInserted = 0
  let questionsInserted = 0

  await withTransaction(async (conn) => {
    for (const bundle of ALL_MISSING_TOPICS) {
      await conn.query(
        `INSERT INTO topics (subject_id, id, name, tagline, tone, icon_name, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           tagline = VALUES(tagline),
           tone = VALUES(tone),
           icon_name = VALUES(icon_name),
           sort_order = VALUES(sort_order)`,
        [
          bundle.subjectId,
          bundle.topicId,
          bundle.name,
          bundle.tagline,
          bundle.tone,
          bundle.iconName,
          bundle.sortOrder,
        ],
      )
      topicsUpserted += 1

      for (const lvl of bundle.levels) {
        const slug = `lvl-${lvl.number}`
        const [existingLvl] = await conn.query<RowDataPacket[]>(
          `SELECT id FROM learning_levels
           WHERE subject_id = ? AND topic_id = ? AND level_slug = ? LIMIT 1`,
          [bundle.subjectId, bundle.topicId, slug],
        )

        let levelId: number
        if (existingLvl.length > 0) {
          levelId = Number(existingLvl[0].id)
          await conn.query(
            `UPDATE learning_levels
             SET title = ?, subtitle = ?, xp_reward = ?, estimated_minutes = ?,
                 concept_intro = ?, key_points_json = ?, code_snippet = ?
             WHERE id = ?`,
            [
              lvl.title,
              lvl.subtitle,
              lvl.xpReward,
              lvl.estimatedMinutes,
              lvl.conceptIntro,
              JSON.stringify(lvl.keyPoints),
              lvl.codeSnippet ?? null,
              levelId,
            ],
          )
        } else {
          const [insertRes] = await conn.query<ResultSetHeader>(
            `INSERT INTO learning_levels
               (subject_id, topic_id, level_slug, level_number, title, subtitle, xp_reward,
                estimated_minutes, concept_intro, key_points_json, code_snippet)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              bundle.subjectId,
              bundle.topicId,
              slug,
              lvl.number,
              lvl.title,
              lvl.subtitle,
              lvl.xpReward,
              lvl.estimatedMinutes,
              lvl.conceptIntro,
              JSON.stringify(lvl.keyPoints),
              lvl.codeSnippet ?? null,
            ],
          )
          levelId = insertRes.insertId
          levelsInserted += 1
        }

        // Idempotent question upsert by (level_id, sort_order = 1)
        const [existingQ] = await conn.query<RowDataPacket[]>(
          'SELECT id FROM quiz_questions WHERE level_id = ? AND sort_order = 1 LIMIT 1',
          [levelId],
        )
        if (existingQ.length === 0) {
          await conn.query(
            `INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
             VALUES (?, ?, ?, ?, ?, 1)`,
            [
              levelId,
              lvl.question.prompt,
              JSON.stringify(lvl.question.options),
              lvl.question.correctIndex,
              lvl.question.explanation,
            ],
          )
          questionsInserted += 1
        }
      }
    }
  })

  const [audit] = await pool.query<RowDataPacket[]>(`
    SELECT t.subject_id, t.id AS topic_id,
           COUNT(DISTINCT l.id) AS levels,
           COUNT(q.id) AS questions
    FROM topics t
    LEFT JOIN learning_levels l ON l.subject_id = t.subject_id AND l.topic_id = t.id
    LEFT JOIN quiz_questions q ON q.level_id = l.id
    GROUP BY t.subject_id, t.id
    ORDER BY t.subject_id, t.sort_order
  `)

  const totalLevels = audit.reduce((s, r) => s + Number(r.levels), 0)
  const totalQuestions = audit.reduce((s, r) => s + Number(r.questions), 0)
  const incomplete = audit.filter((r) => Number(r.levels) < 10 || Number(r.questions) < 10)

  console.log(
    JSON.stringify(
      {
        topicsUpserted,
        levelsInserted,
        questionsInserted,
        totalTopicsInDb: audit.length,
        totalLevelsInDb: totalLevels,
        totalQuestionsInDb: totalQuestions,
        incompleteTopics: incomplete,
      },
      null,
      2,
    ),
  )
  await pool.end()
}

seedCurriculum().catch((err) => {
  console.error('[seedCurriculum] Failed:', err)
  process.exit(1)
})
