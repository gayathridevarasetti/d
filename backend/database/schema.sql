-- ============================================================================
-- st. QUEST — Normalized MySQL 8 Database Schema
-- Project: C:\Users\HP\Desktop\st-quest\backend
-- ============================================================================

CREATE DATABASE IF NOT EXISTS st_quest
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE st_quest;

-- 1. Users & Authentication
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(191) NOT NULL,
  username VARCHAR(64) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  is_demo_account TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB;

-- 2. Avatars Catalog (referenced by profiles & ownership)
CREATE TABLE IF NOT EXISTS avatars (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  tagline VARCHAR(255) NOT NULL,
  rarity ENUM('Starter', 'Rare', 'Epic', 'Legendary') NOT NULL DEFAULT 'Starter',
  price_xp INT UNSIGNED NOT NULL DEFAULT 0,
  tone VARCHAR(32) NOT NULL DEFAULT 'primary',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. User Profiles & Preferences
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  display_name VARCHAR(120) NOT NULL,
  bio VARCHAR(500) NOT NULL DEFAULT '',
  college VARCHAR(160) NOT NULL DEFAULT '',
  branch VARCHAR(160) NOT NULL DEFAULT '',
  academic_year VARCHAR(64) NOT NULL DEFAULT '',
  selected_avatar_id VARCHAR(64) NOT NULL DEFAULT 'orbit-spark',
  daily_goal_minutes INT UNSIGNED NOT NULL DEFAULT 15,
  learning_style ENUM('Visual & Interactive', 'Problem-first', 'Concise Notes') NOT NULL DEFAULT 'Visual & Interactive',
  streak_days INT UNSIGNED NOT NULL DEFAULT 0,
  last_active_date DATE NULL,
  notify_streak TINYINT(1) NOT NULL DEFAULT 1,
  notify_replies TINYINT(1) NOT NULL DEFAULT 1,
  notify_leaderboard TINYINT(1) NOT NULL DEFAULT 0,
  notify_break_prompt TINYINT(1) NOT NULL DEFAULT 1,
  privacy_global_leaderboard TINYINT(1) NOT NULL DEFAULT 1,
  privacy_show_college TINYINT(1) NOT NULL DEFAULT 1,
  privacy_friends_comparison TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_profile_avatar FOREIGN KEY (selected_avatar_id) REFERENCES avatars(id)
) ENGINE=InnoDB;

-- 4. User Avatar Ownership
CREATE TABLE IF NOT EXISTS user_avatars (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  avatar_id VARCHAR(64) NOT NULL,
  acquired_via ENUM('starter', 'xp_shop', 'achievement') NOT NULL DEFAULT 'starter',
  acquired_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_avatar (user_id, avatar_id),
  CONSTRAINT fk_user_avatars_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_avatars_avatar FOREIGN KEY (avatar_id) REFERENCES avatars(id)
) ENGINE=InnoDB;

-- 5. Subjects
CREATE TABLE IF NOT EXISTS subjects (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  short_name VARCHAR(40) NOT NULL,
  description VARCHAR(300) NOT NULL,
  tone VARCHAR(32) NOT NULL DEFAULT 'primary',
  icon_name VARCHAR(64) NOT NULL DEFAULT 'Sparkles',
  sort_order INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- 6. User Selected Priority Subjects
CREATE TABLE IF NOT EXISTS user_selected_subjects (
  user_id BIGINT UNSIGNED NOT NULL,
  subject_id VARCHAR(64) NOT NULL,
  selected_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, subject_id),
  CONSTRAINT fk_uss_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_uss_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Topics (Learning Worlds)
CREATE TABLE IF NOT EXISTS topics (
  id VARCHAR(64) NOT NULL,
  subject_id VARCHAR(64) NOT NULL,
  name VARCHAR(120) NOT NULL,
  tagline VARCHAR(255) NOT NULL,
  tone VARCHAR(32) NOT NULL DEFAULT 'primary',
  icon_name VARCHAR(64) NOT NULL DEFAULT 'Sparkles',
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (subject_id, id),
  CONSTRAINT fk_topics_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Learning Levels
CREATE TABLE IF NOT EXISTS learning_levels (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_id VARCHAR(64) NOT NULL,
  topic_id VARCHAR(64) NOT NULL,
  level_slug VARCHAR(64) NOT NULL,
  level_number INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  subtitle VARCHAR(255) NOT NULL,
  xp_reward INT UNSIGNED NOT NULL DEFAULT 60,
  estimated_minutes INT UNSIGNED NOT NULL DEFAULT 4,
  concept_intro TEXT NOT NULL,
  key_points_json JSON NOT NULL,
  code_snippet TEXT NULL,
  UNIQUE KEY uq_level_slug (subject_id, topic_id, level_slug),
  UNIQUE KEY uq_level_number (subject_id, topic_id, level_number),
  CONSTRAINT fk_levels_topic FOREIGN KEY (subject_id, topic_id) REFERENCES topics(subject_id, id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Quiz Questions
CREATE TABLE IF NOT EXISTS quiz_questions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  level_id BIGINT UNSIGNED NOT NULL,
  prompt TEXT NOT NULL,
  options_json JSON NOT NULL,
  correct_index TINYINT UNSIGNED NOT NULL,
  explanation TEXT NOT NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_questions_level FOREIGN KEY (level_id) REFERENCES learning_levels(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. User Level Progress
CREATE TABLE IF NOT EXISTS user_level_progress (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  level_id BIGINT UNSIGNED NOT NULL,
  completed TINYINT(1) NOT NULL DEFAULT 0,
  best_stars TINYINT UNSIGNED NOT NULL DEFAULT 0,
  best_score INT UNSIGNED NOT NULL DEFAULT 0,
  total_questions INT UNSIGNED NOT NULL DEFAULT 0,
  first_completed_at TIMESTAMP NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_level (user_id, level_id),
  CONSTRAINT chk_best_stars CHECK (best_stars <= 3),
  CONSTRAINT fk_ulp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ulp_level FOREIGN KEY (level_id) REFERENCES learning_levels(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. Quiz Attempts Log
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  level_id BIGINT UNSIGNED NOT NULL,
  score INT UNSIGNED NOT NULL,
  total_questions INT UNSIGNED NOT NULL,
  stars_earned TINYINT UNSIGNED NOT NULL,
  xp_awarded INT UNSIGNED NOT NULL DEFAULT 0,
  answers_json JSON NOT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_attempts_user_level (user_id, level_id),
  CONSTRAINT fk_qa_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_qa_level FOREIGN KEY (level_id) REFERENCES learning_levels(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 12. XP Balances (spendable vs lifetime)
CREATE TABLE IF NOT EXISTS xp_balances (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  spendable_xp INT UNSIGNED NOT NULL DEFAULT 0,
  lifetime_xp INT UNSIGNED NOT NULL DEFAULT 0,
  weekly_xp INT UNSIGNED NOT NULL DEFAULT 0,
  weekly_period_key CHAR(10) NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_xp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 13. Immutable XP Transaction Ledger (anti-farming idempotency key)
CREATE TABLE IF NOT EXISTS xp_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  amount INT NOT NULL,
  transaction_type ENUM(
    'level_clear',
    'star_bonus',
    'quest_claim',
    'doubt_posted',
    'answer_submitted',
    'avatar_purchase',
    'reward_redemption',
    'seed_grant'
  ) NOT NULL,
  subject_id VARCHAR(64) NULL,
  reference_type VARCHAR(64) NULL,
  reference_id VARCHAR(128) NULL,
  description VARCHAR(255) NOT NULL,
  idempotency_key VARCHAR(191) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_xp_tx_idempotency (idempotency_key),
  KEY idx_xp_tx_user_created (user_id, created_at DESC),
  CONSTRAINT fk_xptx_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_xptx_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 14. Quests Catalog (Daily, Weekly, Mystery)
CREATE TABLE IF NOT EXISTS quests (
  id VARCHAR(64) PRIMARY KEY,
  category ENUM('daily', 'weekly', 'mystery') NOT NULL,
  title VARCHAR(160) NOT NULL,
  description VARCHAR(400) NOT NULL,
  xp_reward INT UNSIGNED NOT NULL,
  target_value INT UNSIGNED NOT NULL,
  metric_key VARCHAR(64) NOT NULL,
  tone VARCHAR(32) NOT NULL DEFAULT 'primary',
  icon_name VARCHAR(64) NOT NULL DEFAULT 'Sparkles',
  clue VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 15. User Quest Progress
CREATE TABLE IF NOT EXISTS user_quest_progress (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  quest_id VARCHAR(64) NOT NULL,
  period_key CHAR(10) NOT NULL,
  progress_value INT UNSIGNED NOT NULL DEFAULT 0,
  is_revealed TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_uqp_period (user_id, quest_id, period_key),
  CONSTRAINT fk_uqp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_uqp_quest FOREIGN KEY (quest_id) REFERENCES quests(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 16. Quest Reward Claims (prevents duplicate claims per period)
CREATE TABLE IF NOT EXISTS quest_claims (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  quest_id VARCHAR(64) NOT NULL,
  period_key CHAR(10) NOT NULL,
  xp_awarded INT UNSIGNED NOT NULL,
  claimed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_quest_claim_period (user_id, quest_id, period_key),
  CONSTRAINT fk_qc_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_qc_quest FOREIGN KEY (quest_id) REFERENCES quests(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 17. Doubts (shared by Ask & Explore, Community, and Learning Arena)
CREATE TABLE IF NOT EXISTS doubts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  subject_id VARCHAR(64) NOT NULL,
  topic_id VARCHAR(64) NOT NULL,
  level_id BIGINT UNSIGNED NULL,
  title VARCHAR(220) NOT NULL,
  description TEXT NOT NULL,
  code_snippet TEXT NULL,
  instant_summary TEXT NOT NULL,
  instant_takeaways_json JSON NOT NULL,
  instant_tip VARCHAR(300) NOT NULL DEFAULT '',
  trending_score INT UNSIGNED NOT NULL DEFAULT 60,
  normalized_title_hash CHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_doubt_dedup (user_id, subject_id, topic_id, normalized_title_hash),
  KEY idx_doubts_subject_topic (subject_id, topic_id),
  KEY idx_doubts_trending (trending_score DESC, created_at DESC),
  CONSTRAINT fk_doubts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_doubts_topic FOREIGN KEY (subject_id, topic_id) REFERENCES topics(subject_id, id),
  CONSTRAINT fk_doubts_level FOREIGN KEY (level_id) REFERENCES learning_levels(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 18. Community Peer Answers
CREATE TABLE IF NOT EXISTS doubt_answers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  doubt_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  approach_label VARCHAR(80) NOT NULL DEFAULT 'Alternative View',
  content TEXT NOT NULL,
  helpful_count INT UNSIGNED NOT NULL DEFAULT 0,
  xp_awarded TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_answers_doubt (doubt_id, created_at DESC),
  CONSTRAINT fk_answers_doubt FOREIGN KEY (doubt_id) REFERENCES doubts(id) ON DELETE CASCADE,
  CONSTRAINT fk_answers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 19. Follow-up Messages
CREATE TABLE IF NOT EXISTS doubt_follow_ups (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  doubt_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  role ENUM('student', 'instant') NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_followups_doubt (doubt_id, created_at ASC),
  CONSTRAINT fk_followups_doubt FOREIGN KEY (doubt_id) REFERENCES doubts(id) ON DELETE CASCADE,
  CONSTRAINT fk_followups_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 20. Helpful Votes
CREATE TABLE IF NOT EXISTS answer_helpful_votes (
  user_id BIGINT UNSIGNED NOT NULL,
  answer_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, answer_id),
  CONSTRAINT fk_helpful_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_helpful_answer FOREIGN KEY (answer_id) REFERENCES doubt_answers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 21. Saved Answers (Bookmarks)
CREATE TABLE IF NOT EXISTS saved_answers (
  user_id BIGINT UNSIGNED NOT NULL,
  answer_id BIGINT UNSIGNED NOT NULL,
  saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, answer_id),
  CONSTRAINT fk_saved_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_answer FOREIGN KEY (answer_id) REFERENCES doubt_answers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 22. Study Squads
CREATE TABLE IF NOT EXISTS squads (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(400) NOT NULL,
  avatar_id VARCHAR(64) NOT NULL DEFAULT 'orbit-spark',
  tone VARCHAR(32) NOT NULL DEFAULT 'primary',
  weekly_goal_xp INT UNSIGNED NOT NULL DEFAULT 1200,
  created_by_user_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_squads_creator FOREIGN KEY (created_by_user_id) REFERENCES users(id),
  CONSTRAINT fk_squads_avatar FOREIGN KEY (avatar_id) REFERENCES avatars(id)
) ENGINE=InnoDB;

-- 23. Squad Subject Interests
CREATE TABLE IF NOT EXISTS squad_subjects (
  squad_id BIGINT UNSIGNED NOT NULL,
  subject_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (squad_id, subject_id),
  CONSTRAINT fk_squad_subj_squad FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE CASCADE,
  CONSTRAINT fk_squad_subj_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 24. Squad Memberships
CREATE TABLE IF NOT EXISTS squad_members (
  squad_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  role ENUM('Leader', 'Member') NOT NULL DEFAULT 'Member',
  weekly_xp_contribution INT UNSIGNED NOT NULL DEFAULT 0,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (squad_id, user_id),
  CONSTRAINT fk_sm_squad FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE CASCADE,
  CONSTRAINT fk_sm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 25. Squad Invitations
CREATE TABLE IF NOT EXISTS squad_invitations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  squad_id BIGINT UNSIGNED NOT NULL,
  invited_user_id BIGINT UNSIGNED NOT NULL,
  invited_by_user_id BIGINT UNSIGNED NOT NULL,
  status ENUM('pending', 'accepted', 'declined') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP NULL,
  UNIQUE KEY uq_pending_invite (squad_id, invited_user_id),
  CONSTRAINT fk_inv_squad FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE CASCADE,
  CONSTRAINT fk_inv_user FOREIGN KEY (invited_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_inv_by FOREIGN KEY (invited_by_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 26. Squad Discussion & Activity Messages
CREATE TABLE IF NOT EXISTS squad_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  squad_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  kind ENUM('chat', 'milestone') NOT NULL DEFAULT 'chat',
  message_text VARCHAR(800) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_squad_msg_created (squad_id, created_at ASC),
  CONSTRAINT fk_smsg_squad FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE CASCADE,
  CONSTRAINT fk_smsg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 27. Rewards Catalog
CREATE TABLE IF NOT EXISTS rewards (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  description VARCHAR(400) NOT NULL,
  category ENUM('Profile Perks', 'Learning Boosts', 'Campus Demo', 'Titles & Emblems') NOT NULL,
  cost_xp INT UNSIGNED NOT NULL,
  min_level INT UNSIGNED NOT NULL DEFAULT 1,
  min_streak INT UNSIGNED NOT NULL DEFAULT 0,
  tone VARCHAR(32) NOT NULL DEFAULT 'amber',
  icon_name VARCHAR(64) NOT NULL DEFAULT 'Trophy',
  is_demo_reward TINYINT(1) NOT NULL DEFAULT 1,
  demo_note VARCHAR(255) NOT NULL DEFAULT 'Demo reward only — no external fulfillment.',
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 28. Reward Redemptions (prevents duplicate redemptions)
CREATE TABLE IF NOT EXISTS reward_redemptions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  reward_id VARCHAR(64) NOT NULL,
  xp_cost INT UNSIGNED NOT NULL,
  status ENUM('Redeemed (Demo)', 'Fulfilled', 'Cancelled') NOT NULL DEFAULT 'Redeemed (Demo)',
  redeemed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_reward (user_id, reward_id),
  CONSTRAINT fk_rr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_rr_reward FOREIGN KEY (reward_id) REFERENCES rewards(id)
) ENGINE=InnoDB;

-- 29. Achievements Catalog
CREATE TABLE IF NOT EXISTS achievements (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL,
  criteria_key VARCHAR(64) NOT NULL,
  target_value INT UNSIGNED NOT NULL DEFAULT 1,
  tone VARCHAR(32) NOT NULL DEFAULT 'mint'
) ENGINE=InnoDB;

-- 30. User Unlocked Achievements
CREATE TABLE IF NOT EXISTS user_achievements (
  user_id BIGINT UNSIGNED NOT NULL,
  achievement_id VARCHAR(64) NOT NULL,
  unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, achievement_id),
  CONSTRAINT fk_ua_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ua_ach FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 31. User Activity Logs
CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  kind ENUM('level', 'doubt', 'answer', 'avatar', 'profile', 'quest', 'squad', 'reward') NOT NULL,
  title VARCHAR(180) NOT NULL,
  detail VARCHAR(320) NOT NULL DEFAULT '',
  xp_delta INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_activity_user_created (user_id, created_at DESC),
  CONSTRAINT fk_act_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
