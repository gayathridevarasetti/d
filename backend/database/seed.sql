-- ============================================================================
-- st. QUEST — Initial Seed Data (LOCAL DEVELOPMENT / DEMO ONLY)
-- Run AFTER database/schema.sql
--
-- Local demo test account (never use in production):
--   Email:    demo@stquest.local
--   Username: aarav_quest
--   Password: DemoQuest@2026
--   Hash generated with bcryptjs (10 rounds) via: npm run hash:demo
-- ============================================================================

USE st_quest;

-- Avatars Catalog
INSERT INTO avatars (id, name, tagline, rarity, price_xp, tone) VALUES
  ('orbit-spark', 'Orbit Spark', 'Clean starter crest for curious minds.', 'Starter', 0, 'primary'),
  ('prism-node', 'Prism Node', 'Balanced geometry for structured thinkers.', 'Starter', 0, 'secondary'),
  ('signal-pulse', 'Signal Pulse', 'Sharp frequency lines for rapid solvers.', 'Rare', 150, 'secondary'),
  ('circuit-bloom', 'Circuit Bloom', 'Precision trace emblem inspired by silicon wafers.', 'Rare', 200, 'mint'),
  ('ember-hex', 'Ember Hex', 'Warm hexagonal sigil celebrating daily streaks.', 'Rare', 260, 'amber'),
  ('vector-wing', 'Vector Wing', 'Minimal directional crest built for momentum.', 'Epic', 400, 'primary'),
  ('coral-delta', 'Coral Delta', 'High-contrast triangle motif for bold problem solvers.', 'Epic', 480, 'coral'),
  ('chrono-ring', 'Chrono Ring', 'Five-minute mastery ring in violet and cyan.', 'Epic', 560, 'secondary'),
  ('apex-lattice', 'Apex Lattice', 'Interlocking cube matrix reserved for systems builders.', 'Legendary', 900, 'amber'),
  ('nebula-crown', 'Nebula Crest', 'Signature prism emblem for dedicated quest explorers.', 'Legendary', 1450, 'primary')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Subjects
INSERT INTO subjects (id, name, short_name, description, tone, icon_name, sort_order) VALUES
  ('dsa', 'DSA', 'DSA', 'Data structures, algorithms, and pattern-driven problem solving.', 'primary', 'Binary', 1),
  ('os', 'Operating Systems', 'OS', 'Processes, threads, scheduling, deadlocks, and virtual memory.', 'coral', 'Cpu', 2),
  ('dbms', 'DBMS', 'DBMS', 'Relational design, SQL fluency, indexing, and ACID transactions.', 'secondary', 'Database', 3),
  ('cn', 'Computer Networks', 'CN', 'OSI layers, IP addressing, TCP reliability, and HTTP internals.', 'mint', 'Globe', 4),
  ('coa', 'COA', 'COA', 'CPU architecture, instruction pipelines, caching, and memory buses.', 'amber', 'Microchip', 5),
  ('java-oop', 'Java OOP', 'Java OOP', 'Encapsulation, polymorphism, collections, and clean object design.', 'coral', 'Coffee', 6),
  ('aptitude', 'Aptitude', 'Aptitude', 'Sharp quantitative intuition, puzzles, and fast mental estimation.', 'amber', 'Brain', 7),
  ('maths', 'Mathematics', 'Maths', 'Discrete maths, probability, linear algebra, and proof instincts.', 'secondary', 'Sigma', 8),
  ('aiml', 'AI/ML', 'AI/ML', 'Foundations of learning models, loss curves, and evaluation.', 'primary', 'Sparkles', 9)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Topics (including all 10 DSA Learning Worlds)
INSERT INTO topics (subject_id, id, name, tagline, tone, icon_name, sort_order) VALUES
  ('dsa', 'arrays', 'Arrays', 'Contiguous memory, two pointers, prefix sums, and Kadane rhythm.', 'primary', 'LayoutGrid', 1),
  ('dsa', 'strings', 'Strings', 'Immutability, anagrams, frequency maps, and rolling hashes.', 'secondary', 'Type', 2),
  ('dsa', 'linked-lists', 'Linked Lists', 'Pointer choreography, cycles, reversal, and sentinel nodes.', 'mint', 'Link2', 3),
  ('dsa', 'stacks', 'Stacks', 'LIFO discipline, balanced parsing, and monotonic power.', 'amber', 'Layers', 4),
  ('dsa', 'queues', 'Queues', 'FIFO scheduling, circular buffers, and BFS frontiers.', 'coral', 'ListOrdered', 5),
  ('dsa', 'recursion', 'Recursion', 'Base cases, shrinking subproblems, and backtracking trees.', 'primary', 'Repeat', 6),
  ('dsa', 'searching-sorting', 'Searching & Sorting', 'Binary search boundaries, merge sort, and partition logic.', 'secondary', 'Search', 7),
  ('dsa', 'trees', 'Trees', 'Hierarchical thinking, traversals, BST invariants, and LCA.', 'mint', 'GitFork', 8),
  ('dsa', 'graphs', 'Graphs', 'Connected components, shortest paths, and dependency graphs.', 'coral', 'Network', 9),
  ('dsa', 'dp', 'Dynamic Programming', 'Overlapping subproblems, memoization, and state transitions.', 'amber', 'Sparkles', 10),
  ('os', 'processes', 'Processes & Threads', 'Context switching, PCB layouts, and shared memory.', 'coral', 'Cpu', 1),
  ('dbms', 'normalization', 'Normalization', 'Functional dependencies from 1NF through BCNF.', 'secondary', 'Table2', 1),
  ('cn', 'transport', 'TCP & UDP', 'Handshakes, flow control, and congestion windows.', 'mint', 'ArrowLeftRight', 1),
  ('maths', 'discrete', 'Discrete Structures', 'Sets, combinatorics, logic tables, and induction.', 'secondary', 'Hash', 1),
  ('aiml', 'foundations', 'ML Foundations', 'Supervised signals, overfitting, and gradient descent.', 'primary', 'Sparkles', 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Sample Learning Levels (DSA -> Arrays)
INSERT INTO learning_levels
  (subject_id, topic_id, level_slug, level_number, title, subtitle, xp_reward, estimated_minutes, concept_intro, key_points_json, code_snippet)
VALUES
  ('dsa', 'arrays', 'lvl-1', 1, 'Memory & Contiguous Blocks', 'Why index lookups take constant time', 60, 3,
   'Arrays store elements back-to-back in contiguous memory, enabling instant O(1) random access.',
   JSON_ARRAY('Address formula: base + index * sizeof(T).', 'No traversal is needed for direct access.', 'Trade-off: middle insertion requires shifting.'),
   'addr(arr[i]) = base + (i * sizeof(T))'),
  ('dsa', 'arrays', 'lvl-2', 2, 'Traversal & Invariants', 'Track min, max, and running state in one pass', 60, 4,
   'Single-pass scans maintain a loop invariant to solve tracking problems in O(n) time and O(1) space.',
   JSON_ARRAY('Initialize bestMax to arr[0] for negative arrays.', 'State your invariant clearly before coding.'),
   'let maxVal = arr[0]; for (const x of arr) maxVal = Math.max(maxVal, x)'),
  ('dsa', 'arrays', 'lvl-3', 3, 'Insert, Shift & Delete Costs', 'Why position changes performance dramatically', 70, 4,
   'Appending to a dynamic array is amortized O(1), while inserting at index 0 shifts every element right.',
   JSON_ARRAY('Front insertion shifts n items -> O(n).', 'Dynamic arrays double capacity occasionally.'),
   'for (let i = n; i > 0; i--) arr[i] = arr[i - 1]'),
  ('dsa', 'arrays', 'lvl-4', 4, 'Two Pointers Foundation', 'Converging indices to avoid nested loops', 80, 5,
   'Two pointers replace O(n^2) brute-force pair checks with coordinated O(n) movement.',
   JSON_ARRAY('Opposite-direction pointers work on sorted pair sums.', 'Slow/fast pointers filter in place.'),
   'let l = 0, r = n - 1; while (l < r) { swap(a[l++], a[r--]) }'),
  ('dsa', 'arrays', 'lvl-5', 5, 'Prefix Sums & Range Queries', 'Answer subarray sums in constant time', 80, 5,
   'Precomputing cumulative sums transforms every range sum query from O(n) into O(1).',
   JSON_ARRAY('rangeSum(L, R) = prefix[R + 1] - prefix[L].', 'Works with negative numbers alongside a hash map.'),
   'rangeSum(L, R) = prefix[R + 1] - prefix[L]'),
  ('dsa', 'arrays', 'lvl-6', 6, 'Sliding Window Rhythm', 'Reuse overlapping subarray work efficiently', 90, 5,
   'Slide the window by adding the entering element and subtracting the leaving element.',
   JSON_ARRAY('Fixed windows update in O(1) per shift.', 'Each element enters and leaves at most once.'),
   'windowSum += arr[right] - arr[right - k]'),
  ('dsa', 'arrays', 'lvl-7', 7, 'Index Math & Bounds', 'Rotate arrays and prevent off-by-one bugs', 90, 5,
   'Modular arithmetic wraps indices cleanly while three-reverse rotates arrays in O(1) space.',
   JSON_ARRAY('Always reduce k = k % n before rotating.', 'Use mid = left + floor((right - left) / 2).'),
   'k = k % n; reverse(0, n-1); reverse(0, k-1); reverse(k, n-1)'),
  ('dsa', 'arrays', 'lvl-8', 8, 'Kadane Algorithm', 'Local choice unlocking global maximum sum', 100, 6,
   'At every index, either extend the running subarray or start fresh at the current element.',
   JSON_ARRAY('curr = max(arr[i], curr + arr[i]).', 'Seed with arr[0] for all-negative arrays.'),
   'curr = Math.max(arr[i], curr + arr[i]); best = Math.max(best, curr)'),
  ('dsa', 'arrays', 'lvl-9', 9, 'In-Place Partitioning', 'Dutch National Flag & three-way sorting', 110, 6,
   'Partition arrays into meaningful zones in one sweep using low, mid, and high boundary pointers.',
   JSON_ARRAY('Do not increment mid after swapping with high.', 'Runs in O(n) time and O(1) extra space.'),
   'if (a[mid] === 0) swap(low++, mid++); else if (a[mid] === 1) mid++; else swap(mid, high--)'),
  ('dsa', 'arrays', 'lvl-10', 10, 'Arrays Mastery Check', 'Combine patterns under real constraints', 140, 6,
   'Identify the right array pattern immediately from input constraints and target goals.',
   JSON_ARRAY('Sorted pairs -> Two Pointers.', 'Negatives + sum k -> Prefix Sum + Hash Map.'),
   '// Choose pattern from constraints first')
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- Sample Quiz Questions for Level 1..3
INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'If a 32-bit int array starts at address 1000 (4 bytes each), what is the address of arr[5]?',
       JSON_ARRAY('1005', '1016', '1020', '1024'), 2, '1000 + (5 * 4) = 1020.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-1';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'Why is initializing maxVal = 0 dangerous on an array?',
       JSON_ARRAY('Causes out-of-bounds', 'Fails on all-negative arrays', 'Doubles runtime', 'Breaks sorting'),
       1, 'For [-12, -5, -9], 0 is larger than every actual element.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-2';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'Worst-case time complexity to insert at index 0 of an n-element array?',
       JSON_ARRAY('O(1)', 'O(log n)', 'O(n)', 'O(n log n)'),
       2, 'All n elements shift one position right to open index 0.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-3';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'On a sorted array, if arr[l] + arr[r] > target, which pointer should move?',
       JSON_ARRAY('l++', 'r--', 'Both outward', 'Reset to 0'),
       1, 'Moving r left decreases the pair sum in an ascending sorted array.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-4';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'When does Prefix Sum + Hash Map beat pure Sliding Window for subarray sum?',
       JSON_ARRAY('With negative numbers', 'When length is even', 'With 1 element', 'Never'),
       0, 'Negative numbers break sliding window monotonicity.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-5';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'Time complexity of fixed-size window max sum using sliding window?',
       JSON_ARRAY('O(n*k)', 'O(n)', 'O(k^2)', 'O(n log n)'),
       1, 'Each shift adds one entering item and subtracts one leaving item.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-6';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'Rotating an array of length 5 right by 12 steps equals rotating right by:',
       JSON_ARRAY('0', '2', '3', '5'),
       1, '12 % 5 = 2 full remainder steps.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-7';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'Maximum contiguous subarray sum of [-2, 1, -3, 4, -1, 2, 1, -5, 4]?',
       JSON_ARRAY('5', '6', '7', '8'),
       1, 'Subarray [4, -1, 2, 1] sums to 6.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-8';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'Space complexity of Dutch National Flag partitioning?',
       JSON_ARRAY('O(1)', 'O(log n)', 'O(n)', 'O(n^2)'),
       0, 'Only three index pointers are maintained in place.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-9';

INSERT INTO quiz_questions (level_id, prompt, options_json, correct_index, explanation, sort_order)
SELECT id, 'Pattern to count subarrays summing to k when negatives exist in O(n)?',
       JSON_ARRAY('Pure Sliding Window', 'Prefix Sum + Hash Map', 'Selection Sort', 'Two Pointers'),
       1, 'Tracking prefix frequency counts negative-aware subarrays accurately.', 1
FROM learning_levels WHERE subject_id = 'dsa' AND topic_id = 'arrays' AND level_slug = 'lvl-10';

-- Quests Catalog
INSERT INTO quests (id, category, title, description, xp_reward, target_value, metric_key, tone, icon_name, clue) VALUES
  ('daily-complete-level', 'daily', 'Clear One Arena Level', 'Complete any Learning Arena level today.', 75, 1, 'daily_levels_completed', 'primary', 'Orbit', NULL),
  ('daily-attempt-quiz', 'daily', 'Attempt a Concept Quiz', 'Submit answers to one level quiz today.', 50, 1, 'daily_quizzes_attempted', 'secondary', 'Brain', NULL),
  ('daily-answer-doubt', 'daily', 'Answer a Peer Doubt', 'Share one helpful approach in Community.', 85, 1, 'daily_answers_submitted', 'mint', 'MessageSquarePlus', NULL),
  ('daily-revise-concepts', 'daily', 'Revise Five Core Concepts', 'Review 5 concise concept cards today.', 65, 5, 'daily_concepts_revised', 'amber', 'BookOpen', NULL),
  ('daily-ask-curiosity', 'daily', 'Spark a Curiosity Question', 'Submit one genuine doubt today.', 45, 1, 'daily_doubts_asked', 'coral', 'HelpCircle', NULL),
  ('weekly-ten-levels', 'weekly', 'Arena Climber', 'Complete 10 distinct Learning Arena levels this week.', 320, 10, 'weekly_levels_completed', 'primary', 'Trophy', NULL),
  ('weekly-streak-five', 'weekly', 'Steady Signal', 'Maintain a 5-day active streak.', 220, 5, 'weekly_streak_days', 'amber', 'Flame', NULL),
  ('weekly-five-answers', 'weekly', 'Peer Mentor', 'Contribute 5 solutions to peers this week.', 260, 5, 'weekly_answers_submitted', 'mint', 'Users', NULL),
  ('weekly-helpful-marks', 'weekly', 'Signal Curator', 'Mark 3 helpful community answers.', 160, 3, 'weekly_helpful_given', 'secondary', 'ThumbsUp', NULL),
  ('mystery-perfect-quiz', 'mystery', 'Precision Run', 'Score 100% on any Learning Arena quiz today.', 150, 1, 'mystery_perfect_quiz', 'primary', 'Sparkles', 'Accuracy unlocks this sealed bonus challenge.')
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- Demo Rewards Catalog
INSERT INTO rewards (id, title, description, category, cost_xp, min_level, min_streak, tone, icon_name, is_demo_reward, demo_note) VALUES
  ('rew-streak-shield', 'Streak Freeze Pass (Demo)', 'Protects one missed study day inside the local prototype.', 'Learning Boosts', 180, 1, 0, 'amber', 'Shield', 1, 'Demo perk — no external fulfillment.'),
  ('rew-title-debugger', 'Title: Pattern Seeker', 'Exclusive digital profile title for consistent progress.', 'Titles & Emblems', 240, 2, 0, 'primary', 'Award', 1, 'Digital profile cosmetic.'),
  ('rew-theme-accent', 'Aurora Ring Frame', 'Violet-cyan showcase ring badge.', 'Profile Perks', 320, 3, 0, 'secondary', 'Sparkles', 1, 'Digital profile cosmetic.'),
  ('rew-cheat-sheet-pack', 'Core CS Revision Blueprint', 'Demo voucher representing a quick-reference pack.', 'Learning Boosts', 400, 1, 5, 'mint', 'BookOpen', 1, 'Demo reward — external PDF link not connected.'),
  ('rew-campus-coffee', 'Campus Café Voucher (Demo)', 'Illustrative partner perk placeholder.', 'Campus Demo', 750, 4, 0, 'coral', 'Coffee', 1, 'Demo placeholder — no real voucher issued.'),
  ('rew-title-architect', 'Title: Systems Architect', 'High-tier emblem across engineering worlds.', 'Titles & Emblems', 950, 5, 7, 'amber', 'Crown', 1, 'Digital profile title.')
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- Achievements
INSERT INTO achievements (id, title, description, criteria_key, target_value, tone) VALUES
  ('ach-xp-1000', '1,000+ Lifetime XP', 'Accumulate 1,000 lifetime XP through learning.', 'lifetime_xp', 1000, 'primary'),
  ('ach-streak-7', '7-Day Consistent Streak', 'Maintain a 7-day learning streak.', 'streak_days', 7, 'amber'),
  ('ach-first-reward', 'First Reward Redeemed', 'Redeem one reward from the Rewards Centre.', 'reward_redemptions', 1, 'mint'),
  ('ach-level-5', 'Reached Level 5', 'Progress to Level 5 via genuine XP.', 'user_level', 5, 'secondary')
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- Local Demo Account (ONLY FOR LOCAL DEV TESTING — replace password_hash via `npm run hash:demo`)
INSERT INTO users (email, username, password_hash, role, is_demo_account)
VALUES (
  'demo@stquest.local',
  'aarav_quest',
  '$2b$10$zEDK8tv7SEZTO5XJ3OFowunSchr7.v2N7RA5Xpnn6wSyfGVtWIe6q',
  'student',
  1
)
ON DUPLICATE KEY UPDATE email = VALUES(email);

SET @demo_user_id = (SELECT id FROM users WHERE email = 'demo@stquest.local' LIMIT 1);

INSERT INTO user_profiles (user_id, display_name, bio, college, branch, academic_year, selected_avatar_id, streak_days)
VALUES (
  @demo_user_id,
  'Aarav Sharma',
  'B.Tech CSE demo student turning five-minute breaks into engineering curiosity.',
  'VIT Vellore',
  'Computer Science & Engineering',
  '3rd Year',
  'orbit-spark',
  7
)
ON DUPLICATE KEY UPDATE display_name = VALUES(display_name);

INSERT IGNORE INTO user_avatars (user_id, avatar_id, acquired_via) VALUES
  (@demo_user_id, 'orbit-spark', 'starter'),
  (@demo_user_id, 'prism-node', 'starter');

INSERT IGNORE INTO user_selected_subjects (user_id, subject_id) VALUES
  (@demo_user_id, 'dsa'),
  (@demo_user_id, 'os'),
  (@demo_user_id, 'dbms'),
  (@demo_user_id, 'cn'),
  (@demo_user_id, 'maths'),
  (@demo_user_id, 'aiml');

INSERT INTO xp_balances (user_id, spendable_xp, lifetime_xp, weekly_xp, weekly_period_key)
VALUES (@demo_user_id, 1240, 1240, 340, '2026-12-14')
ON DUPLICATE KEY UPDATE spendable_xp = spendable_xp;
