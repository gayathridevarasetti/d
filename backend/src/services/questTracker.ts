import type { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { getLocalDateKey, getLocalWeekKey } from '../utils/dates.js'

/**
 * Increments a user's quest progress strictly inside a DB transaction
 * when real backend actions occur (level clear, quiz attempt, doubt, answer, helpful vote, revision).
 */
export async function bumpQuestMetric(
  conn: PoolConnection,
  userId: number,
  metricKey: string,
  period: 'daily' | 'weekly',
  amount = 1,
): Promise<void> {
  const periodKey = period === 'weekly' ? getLocalWeekKey() : getLocalDateKey()
  const [quests] = await conn.query<RowDataPacket[]>(
    'SELECT id, category, target_value FROM quests WHERE metric_key = ? AND is_active = 1',
    [metricKey],
  )

  for (const quest of quests) {
    const isRevealedDefault = quest.category === 'mystery' ? 0 : 1
    await conn.query(
      `INSERT INTO user_quest_progress (user_id, quest_id, period_key, progress_value, is_revealed)
       VALUES (?, ?, ?, LEAST(?, ?), ?)
       ON DUPLICATE KEY UPDATE
         progress_value = LEAST(?, progress_value + ?)`,
      [
        userId,
        quest.id,
        periodKey,
        amount,
        Number(quest.target_value),
        isRevealedDefault,
        Number(quest.target_value),
        amount,
      ],
    )
  }
}

export async function syncStreakQuest(
  conn: PoolConnection,
  userId: number,
  streakDays: number,
): Promise<void> {
  const weekKey = getLocalWeekKey()
  const [quests] = await conn.query<RowDataPacket[]>(
    "SELECT id, target_value FROM quests WHERE metric_key = 'weekly_streak_days' AND is_active = 1",
  )

  for (const quest of quests) {
    await conn.query(
      `INSERT INTO user_quest_progress (user_id, quest_id, period_key, progress_value, is_revealed)
       VALUES (?, ?, ?, LEAST(?, ?), 1)
       ON DUPLICATE KEY UPDATE
         progress_value = LEAST(?, GREATEST(progress_value, ?))`,
      [
        userId,
        quest.id,
        weekKey,
        streakDays,
        Number(quest.target_value),
        Number(quest.target_value),
        streakDays,
      ],
    )
  }
}
