import type { Request, Response, NextFunction } from 'express'
import type { RowDataPacket } from 'mysql2/promise'
import { pool } from '../config/db.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { getLocalDateKey, getLocalWeekKey, xpToLevel } from '../utils/dates.js'

/**
 * Returns a single hydrated snapshot for the authenticated student from MySQL.
 * Avoids waterfall requests on initial load and page refresh.
 */
export async function getBootstrap(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub
    const todayKey = getLocalDateKey()
    const weekKey = getLocalWeekKey()

    const [profileRows] = await pool.query<RowDataPacket[]>(
      `SELECT u.id, u.email, u.username, u.role,
              p.display_name, p.bio, p.college, p.branch, p.academic_year,
              p.selected_avatar_id, p.daily_goal_minutes, p.learning_style,
              p.streak_days, p.notify_streak, p.notify_replies, p.notify_leaderboard,
              p.notify_break_prompt, p.privacy_global_leaderboard, p.privacy_show_college,
              p.privacy_friends_comparison,
              COALESCE(x.spendable_xp, 0) AS spendable_xp,
              COALESCE(x.lifetime_xp, 0) AS lifetime_xp,
              COALESCE(IF(x.weekly_period_key = ?, x.weekly_xp, 0), 0) AS weekly_xp
       FROM users u
       JOIN user_profiles p ON p.user_id = u.id
       LEFT JOIN xp_balances x ON x.user_id = u.id
       WHERE u.id = ? LIMIT 1`,
      [weekKey, userId],
    )

    const [selectedSubjects] = await pool.query<RowDataPacket[]>(
      'SELECT subject_id FROM user_selected_subjects WHERE user_id = ?',
      [userId],
    )

    const [subjectXpRows] = await pool.query<RowDataPacket[]>(
      `SELECT subject_id, COALESCE(SUM(amount), 0) AS total_xp
       FROM xp_transactions
       WHERE user_id = ? AND amount > 0 AND subject_id IS NOT NULL
       GROUP BY subject_id`,
      [userId],
    )

    const [levelProgressRows] = await pool.query<RowDataPacket[]>(
      `SELECT l.id AS level_db_id, l.subject_id, l.topic_id, l.level_slug,
              p.completed, p.best_stars, p.best_score, p.total_questions, p.updated_at
       FROM user_level_progress p
       JOIN learning_levels l ON l.id = p.level_id
       WHERE p.user_id = ?`,
      [userId],
    )

    const [ownedAvatars] = await pool.query<RowDataPacket[]>(
      'SELECT avatar_id FROM user_avatars WHERE user_id = ?',
      [userId],
    )

    const [doubtsRows] = await pool.query<RowDataPacket[]>(
      `SELECT d.id, d.user_id, d.subject_id, d.topic_id, d.title, d.description, d.code_snippet,
              d.instant_summary, d.instant_takeaways_json, d.instant_tip, d.trending_score, d.created_at,
              u.username, p.display_name, p.college, p.selected_avatar_id,
              s.name AS subject_name, t.name AS topic_name, l.title AS level_title
       FROM doubts d
       JOIN users u ON u.id = d.user_id
       JOIN user_profiles p ON p.user_id = d.user_id
       JOIN subjects s ON s.id = d.subject_id
       JOIN topics t ON t.subject_id = d.subject_id AND t.id = d.topic_id
       LEFT JOIN learning_levels l ON l.id = d.level_id
       ORDER BY d.created_at DESC
       LIMIT 60`,
    )

    const [answersRows] = await pool.query<RowDataPacket[]>(
      `SELECT a.id, a.doubt_id, a.user_id, a.approach_label, a.content, a.helpful_count, a.created_at,
              u.username, p.display_name, p.college, p.selected_avatar_id
       FROM doubt_answers a
       JOIN users u ON u.id = a.user_id
       JOIN user_profiles p ON p.user_id = a.user_id
       ORDER BY a.created_at DESC`,
    )

    const [followUpRows] = await pool.query<RowDataPacket[]>(
      `SELECT id, doubt_id, role, message_text, created_at
       FROM doubt_follow_ups
       ORDER BY created_at ASC`,
    )

    const [savedRows] = await pool.query<RowDataPacket[]>(
      'SELECT answer_id FROM saved_answers WHERE user_id = ?',
      [userId],
    )

    const [helpfulRows] = await pool.query<RowDataPacket[]>(
      'SELECT answer_id FROM answer_helpful_votes WHERE user_id = ?',
      [userId],
    )

    const [squadRows] = await pool.query<RowDataPacket[]>(
      `SELECT s.id, s.name, s.description, s.avatar_id, s.tone, s.weekly_goal_xp, s.created_at,
              MAX(IF(m.user_id = ?, 1, 0)) AS is_joined
       FROM squads s
       LEFT JOIN squad_members m ON m.squad_id = s.id
       GROUP BY s.id
       ORDER BY s.created_at DESC`,
      [userId],
    )

    const [squadSubjectsRows] = await pool.query<RowDataPacket[]>(
      'SELECT squad_id, subject_id FROM squad_subjects',
    )

    const [squadMembersRows] = await pool.query<RowDataPacket[]>(
      `SELECT sm.squad_id, sm.user_id, sm.role, sm.weekly_xp_contribution,
              u.username, u.is_demo_account, p.display_name, p.college, p.selected_avatar_id
       FROM squad_members sm
       JOIN users u ON u.id = sm.user_id
       JOIN user_profiles p ON p.user_id = sm.user_id`,
    )

    const [squadMessagesRows] = await pool.query<RowDataPacket[]>(
      `SELECT m.id, m.squad_id, m.user_id, m.kind, m.message_text, m.created_at,
              p.display_name, p.selected_avatar_id
       FROM squad_messages m
       JOIN user_profiles p ON p.user_id = m.user_id
       ORDER BY m.created_at ASC`,
    )

    const [inviteRows] = await pool.query<RowDataPacket[]>(
      `SELECT i.id, i.squad_id, i.status, i.created_at,
              s.name AS squad_name, s.description, s.avatar_id, s.tone,
              p.display_name AS invited_by
       FROM squad_invitations i
       JOIN squads s ON s.id = i.squad_id
       JOIN user_profiles p ON p.user_id = i.invited_by_user_id
       WHERE i.invited_user_id = ?`,
      [userId],
    )

    const [redemptionRows] = await pool.query<RowDataPacket[]>(
      `SELECT rr.id, rr.reward_id, r.title, r.category, rr.xp_cost, rr.status, rr.redeemed_at
       FROM reward_redemptions rr
       JOIN rewards r ON r.id = rr.reward_id
       WHERE rr.user_id = ?
       ORDER BY rr.redeemed_at DESC`,
      [userId],
    )

    const [questRows] = await pool.query<RowDataPacket[]>(
      `SELECT q.id, q.category, q.title, q.description, q.xp_reward, q.target_value,
              q.metric_key, q.tone, q.icon_name, q.clue,
              COALESCE(p.progress_value, 0) AS progress_value,
              COALESCE(p.is_revealed, IF(q.category = 'mystery', 0, 1)) AS is_revealed,
              IF(c.id IS NULL, 0, 1) AS is_claimed
       FROM quests q
       LEFT JOIN user_quest_progress p
         ON p.quest_id = q.id AND p.user_id = ? AND p.period_key = IF(q.category = 'weekly', ?, ?)
       LEFT JOIN quest_claims c
         ON c.quest_id = q.id AND c.user_id = ? AND c.period_key = IF(q.category = 'weekly', ?, ?)
       WHERE q.is_active = 1`,
      [userId, weekKey, todayKey, userId, weekKey, todayKey],
    )

    const [activityRows] = await pool.query<RowDataPacket[]>(
      `SELECT id, kind, title, detail, xp_delta, created_at
       FROM activity_logs
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 24`,
      [userId],
    )

    const userRow = profileRows[0]
    sendSuccess(res, {
      user: userRow
        ? {
            ...userRow,
            level: xpToLevel(Number(userRow.lifetime_xp ?? 0)),
          }
        : null,
      selectedSubjects: selectedSubjects.map((r) => String(r.subject_id)),
      subjectXp: Object.fromEntries(
        subjectXpRows.map((r) => [String(r.subject_id), Number(r.total_xp)]),
      ),
      levelProgress: levelProgressRows,
      ownedAvatarIds: ownedAvatars.map((r) => String(r.avatar_id)),
      doubts: doubtsRows,
      answers: answersRows,
      followUps: followUpRows,
      savedAnswerIds: savedRows.map((r) => String(r.answer_id)),
      helpfulAnswerIds: helpfulRows.map((r) => String(r.answer_id)),
      squads: squadRows,
      squadSubjects: squadSubjectsRows,
      squadMembers: squadMembersRows,
      squadMessages: squadMessagesRows,
      squadInvitations: inviteRows,
      rewardRedemptions: redemptionRows,
      quests: questRows,
      activityLog: activityRows,
      todayKey,
      weekKey,
    })
  } catch (err) {
    next(err)
  }
}
