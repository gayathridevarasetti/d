import type { DailyQuestState, QuestDefinition, RevisionConcept } from '@/types/app'

/** Returns local calendar day key formatted as YYYY-MM-DD. */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Returns local Monday-start week key formatted as YYYY-MM-DD. */
export function getLocalWeekKey(date: Date = new Date()): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const dayOfWeek = copy.getDay() // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  copy.setDate(copy.getDate() + diffToMonday)
  return getLocalDateKey(copy)
}

/** Computes milliseconds remaining until next local midnight (for daily reset countdown). */
export function getSecondsUntilNextDay(now: Date = new Date()): number {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000))
}

/** Computes seconds remaining until next local Monday midnight (for weekly reset countdown). */
export function getSecondsUntilNextWeek(now: Date = new Date()): number {
  const dayOfWeek = now.getDay()
  const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek
  const nextMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilMonday)
  return Math.max(0, Math.floor((nextMonday.getTime() - now.getTime()) / 1000))
}

export function formatResetWindow(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    const remHours = hours % 24
    return `${days}d ${remHours}h`
  }
  return `${hours}h ${String(mins).padStart(2, '0')}m`
}

export function createEmptyDailyCounters(): DailyQuestState['dailyCounters'] {
  return {
    levelsCompletedIds: [],
    quizzesAttemptedIds: [],
    answersSubmittedIds: [],
    doubtsAskedIds: [],
    revisedConceptIds: [],
    perfectQuizLevelIds: [],
  }
}

export function createEmptyWeeklyCounters(): DailyQuestState['weeklyCounters'] {
  return {
    levelsCompletedIds: [],
    answersSubmittedIds: [],
    helpfulAnswerIds: [],
  }
}

export function createFreshQuestState(now: Date = new Date()): DailyQuestState {
  return {
    dailyDateKey: getLocalDateKey(now),
    weeklyPeriodKey: getLocalWeekKey(now),
    dailyCounters: createEmptyDailyCounters(),
    weeklyCounters: createEmptyWeeklyCounters(),
    claimedDailyIds: [],
    claimedWeeklyIds: [],
    mysteryRevealed: false,
    mysteryClaimed: false,
  }
}

/**
 * Pure reconciliation helper:
 * - Resets ONLY daily counters, daily claims, and mystery quest when calendar day changes.
 * - Resets ONLY weekly counters and weekly claims when a new Monday-start week begins.
 * - Never touches lifetime XP, spendable XP, level progress, or owned avatars.
 */
export function reconcileQuestPeriods(
  current: DailyQuestState,
  now: Date = new Date(),
): { next: DailyQuestState; dailyReset: boolean; weeklyReset: boolean } {
  const todayKey = getLocalDateKey(now)
  const weekKey = getLocalWeekKey(now)

  const dailyReset = current.dailyDateKey !== todayKey
  const weeklyReset = current.weeklyPeriodKey !== weekKey

  if (!dailyReset && !weeklyReset) {
    return { next: current, dailyReset: false, weeklyReset: false }
  }

  return {
    dailyReset,
    weeklyReset,
    next: {
      dailyDateKey: todayKey,
      weeklyPeriodKey: weekKey,
      dailyCounters: dailyReset ? createEmptyDailyCounters() : current.dailyCounters,
      weeklyCounters: weeklyReset ? createEmptyWeeklyCounters() : current.weeklyCounters,
      claimedDailyIds: dailyReset ? [] : current.claimedDailyIds,
      claimedWeeklyIds: weeklyReset ? [] : current.claimedWeeklyIds,
      mysteryRevealed: dailyReset ? false : current.mysteryRevealed,
      mysteryClaimed: dailyReset ? false : current.mysteryClaimed,
    },
  }
}

export const DAILY_QUESTS: QuestDefinition[] = [
  {
    id: 'daily-complete-level',
    category: 'daily',
    title: 'Clear One Arena Level',
    description: 'Complete any learning level in the Learning Arena today to keep momentum steady.',
    xpReward: 75,
    target: 1,
    tone: 'primary',
    iconName: 'Orbit',
    metric: 'daily_levels_completed',
    ctaLabel: 'Open Arena',
    ctaPath: '/arena',
  },
  {
    id: 'daily-attempt-quiz',
    category: 'daily',
    title: 'Attempt a Concept Quiz',
    description: 'Submit answers to at least one interactive level quiz inside Learning Arena.',
    xpReward: 50,
    target: 1,
    tone: 'secondary',
    iconName: 'Brain',
    metric: 'daily_quizzes_attempted',
    ctaLabel: 'Go to Arrays',
    ctaPath: '/arena/dsa/arrays',
  },
  {
    id: 'daily-answer-doubt',
    category: 'daily',
    title: 'Answer a Peer Doubt',
    description: 'Share one helpful approach inside Community → Solve Others’ Doubts.',
    xpReward: 85,
    target: 1,
    tone: 'mint',
    iconName: 'MessageSquarePlus',
    metric: 'daily_answers_submitted',
    ctaLabel: 'Help a Peer',
    ctaPath: '/community?tab=solve',
  },
  {
    id: 'daily-revise-concepts',
    category: 'daily',
    title: 'Revise Five Core Concepts',
    description: 'Flip through and review five bite-sized engineering concept cards today.',
    xpReward: 65,
    target: 5,
    tone: 'amber',
    iconName: 'BookOpen',
    metric: 'daily_concepts_revised',
    ctaLabel: 'Start Revision',
    opensRevision: true,
  },
  {
    id: 'daily-ask-curiosity',
    category: 'daily',
    title: 'Spark a Curiosity Question',
    description: 'Submit one genuine doubt from a level module or Community to sharpen your intuition.',
    xpReward: 45,
    target: 1,
    tone: 'coral',
    iconName: 'HelpCircle',
    metric: 'daily_doubts_asked',
    ctaLabel: 'Ask in Community',
    ctaPath: '/community?tab=solutions',
  },
]

export const WEEKLY_QUESTS: QuestDefinition[] = [
  {
    id: 'weekly-ten-levels',
    category: 'weekly',
    title: 'Arena Climber',
    description: 'Complete 10 distinct Learning Arena levels before the week resets.',
    xpReward: 320,
    target: 10,
    tone: 'primary',
    iconName: 'Trophy',
    metric: 'weekly_levels_completed',
    ctaLabel: 'Play Arena',
    ctaPath: '/arena',
  },
  {
    id: 'weekly-streak-five',
    category: 'weekly',
    title: 'Steady Signal',
    description: 'Maintain an active learning streak of at least 5 consecutive days.',
    xpReward: 220,
    target: 5,
    tone: 'amber',
    iconName: 'Flame',
    metric: 'weekly_streak_days',
    ctaLabel: 'View Profile',
    ctaPath: '/profile',
  },
  {
    id: 'weekly-five-answers',
    category: 'weekly',
    title: 'Peer Mentor',
    description: 'Contribute 5 solutions to peers’ doubts across the Community feed this week.',
    xpReward: 260,
    target: 5,
    tone: 'mint',
    iconName: 'Users',
    metric: 'weekly_answers_submitted',
    ctaLabel: 'Solve Doubts',
    ctaPath: '/community?tab=solve',
  },
  {
    id: 'weekly-helpful-marks',
    category: 'weekly',
    title: 'Signal Curator',
    description: 'Mark 3 insightful community answers as helpful to surface great explanations.',
    xpReward: 160,
    target: 3,
    tone: 'secondary',
    iconName: 'ThumbsUp',
    metric: 'weekly_helpful_given',
    ctaLabel: 'Explore Solutions',
    ctaPath: '/community?tab=solutions',
  },
]

const MYSTERY_ROTATION: QuestDefinition[] = [
  {
    id: 'mystery-perfect-quiz',
    category: 'mystery',
    title: 'Precision Run',
    description: 'Score 100% on any Learning Arena level quiz today without missing a question.',
    xpReward: 150,
    target: 1,
    tone: 'primary',
    iconName: 'Sparkles',
    metric: 'mystery_perfect_quiz',
    ctaLabel: 'Attempt a Quiz',
    ctaPath: '/arena/dsa/arrays',
    clue: 'Accuracy unlocks this sealed bonus challenge.',
  },
  {
    id: 'mystery-dual-spark',
    category: 'mystery',
    title: 'Dual Spark',
    description: 'Complete 1 Learning Arena level AND post 1 doubt or peer answer today.',
    xpReward: 140,
    target: 2,
    tone: 'secondary',
    iconName: 'Zap',
    metric: 'mystery_dual_spark',
    ctaLabel: 'Open Arena',
    ctaPath: '/arena',
    clue: 'Pair solo mastery with one community interaction.',
  },
  {
    id: 'mystery-recall-and-help',
    category: 'mystery',
    title: 'Recall & Reinforce',
    description: 'Revise 3 concept cards today AND contribute 1 community answer.',
    xpReward: 145,
    target: 2,
    tone: 'amber',
    iconName: 'Award',
    metric: 'mystery_recall_and_help',
    ctaLabel: 'Start Revision',
    opensRevision: true,
    clue: 'Refresh fundamentals, then teach a peer.',
  },
]

export function getDailyMysteryQuest(dateKey: string): QuestDefinition {
  const hash = dateKey.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return MYSTERY_ROTATION[hash % MYSTERY_ROTATION.length]
}

export function getAllActiveQuests(dateKey: string): QuestDefinition[] {
  return [...DAILY_QUESTS, ...WEEKLY_QUESTS, getDailyMysteryQuest(dateKey)]
}

/**
 * Computes exact live quest progress strictly from tracked state (zero random numbers).
 */
export function computeQuestProgress(
  quest: QuestDefinition,
  questState: DailyQuestState,
  streakDays: number,
): number {
  const d = questState.dailyCounters
  const w = questState.weeklyCounters

  switch (quest.metric) {
    case 'daily_levels_completed':
      return Math.min(quest.target, d.levelsCompletedIds.length)
    case 'daily_quizzes_attempted':
      return Math.min(quest.target, d.quizzesAttemptedIds.length)
    case 'daily_answers_submitted':
      return Math.min(quest.target, d.answersSubmittedIds.length)
    case 'daily_doubts_asked':
      return Math.min(quest.target, d.doubtsAskedIds.length)
    case 'daily_concepts_revised':
      return Math.min(quest.target, d.revisedConceptIds.length)
    case 'weekly_levels_completed':
      return Math.min(quest.target, w.levelsCompletedIds.length)
    case 'weekly_streak_days':
      return Math.min(quest.target, streakDays)
    case 'weekly_answers_submitted':
      return Math.min(quest.target, w.answersSubmittedIds.length)
    case 'weekly_helpful_given':
      return Math.min(quest.target, w.helpfulAnswerIds.length)
    case 'mystery_perfect_quiz':
      return Math.min(quest.target, d.perfectQuizLevelIds.length)
    case 'mystery_dual_spark': {
      const didLevel = d.levelsCompletedIds.length > 0 ? 1 : 0
      const didCommunity =
        d.doubtsAskedIds.length > 0 || d.answersSubmittedIds.length > 0 ? 1 : 0
      return Math.min(quest.target, didLevel + didCommunity)
    }
    case 'mystery_recall_and_help': {
      const didRevise = d.revisedConceptIds.length >= 3 ? 1 : 0
      const didAnswer = d.answersSubmittedIds.length > 0 ? 1 : 0
      return Math.min(quest.target, didRevise + didAnswer)
    }
    default:
      return 0
  }
}

export function isQuestClaimed(quest: QuestDefinition, questState: DailyQuestState): boolean {
  if (quest.category === 'daily') return questState.claimedDailyIds.includes(quest.id)
  if (quest.category === 'weekly') return questState.claimedWeeklyIds.includes(quest.id)
  return questState.mysteryClaimed
}

export const REVISION_CONCEPTS: RevisionConcept[] = [
  {
    id: 'rev-arrays-prefix',
    subject: 'DSA',
    topic: 'Arrays',
    title: 'Prefix Sum Trade-off',
    prompt: 'When does precomputing a prefix array beat scanning the subarray each time?',
    takeaway:
      'Whenever you answer multiple range-sum queries on static data: O(n) setup turns every [L, R] query into O(1) via prefix[R + 1] - prefix[L].',
    tone: 'primary',
  },
  {
    id: 'rev-os-threads',
    subject: 'Operating Systems',
    topic: 'Processes & Threads',
    title: 'Shared vs Private Thread Memory',
    prompt: 'Which memory segment stays strictly private to each thread inside one process?',
    takeaway:
      'Each thread owns its own Stack, Registers, and Program Counter; Code, Data, Heap, and open file descriptors are shared across threads.',
    tone: 'coral',
  },
  {
    id: 'rev-dbms-bcnf',
    subject: 'DBMS',
    topic: 'Normalization',
    title: '3NF vs BCNF Check',
    prompt: 'What single rule separates BCNF from 3NF during schema design?',
    takeaway:
      'In every non-trivial functional dependency X → Y, BCNF strictly requires X to be a superkey — removing the prime-attribute exception allowed by 3NF.',
    tone: 'secondary',
  },
  {
    id: 'rev-cn-tcp',
    subject: 'Computer Networks',
    topic: 'TCP & UDP',
    title: 'Why 3-Way Handshake Matters',
    prompt: 'What problem does the third ACK packet solve when establishing a TCP connection?',
    takeaway:
      'It confirms both sides received each other’s random Initial Sequence Numbers and stops delayed duplicate SYN packets from opening phantom sockets.',
    tone: 'mint',
  },
  {
    id: 'rev-dsa-kadane',
    subject: 'DSA',
    topic: 'Arrays',
    title: 'Kadane’s Core Decision',
    prompt: 'At index i, when should Kadane’s algorithm drop the running sum and start fresh?',
    takeaway:
      'Whenever the running sum becomes negative (current + arr[i] < arr[i]), carrying that prefix can only reduce future subarray totals.',
    tone: 'amber',
  },
]
