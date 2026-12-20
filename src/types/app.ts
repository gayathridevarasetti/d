import type { AccentTone } from './navigation'

export interface QuizQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export interface ArenaLevel {
  id: string
  number: number
  title: string
  subtitle: string
  xpReward: number
  estimatedMinutes: number
  conceptIntro: string
  keyPoints: string[]
  codeSnippet?: string
  questions: QuizQuestion[]
}

export interface ArenaTopic {
  id: string
  subjectId: string
  name: string
  tagline: string
  tone: AccentTone
  iconName: string
  levels: ArenaLevel[]
}

export interface ArenaSubject {
  id: string
  name: string
  shortName: string
  description: string
  tone: AccentTone
  iconName: string
  topics: ArenaTopic[]
}

export interface LevelProgressEntry {
  completed: boolean
  stars: number
  bestScore: number
  totalQuestions: number
  completedAt: string
}

export interface InstantExplanation {
  summary: string
  keyTakeaways: string[]
  exampleTip: string
  sourceLabel: string
}

export interface FollowUpMessage {
  id: string
  role: 'student' | 'instant'
  text: string
  createdAt: string
}

export interface CommunityAnswer {
  id: string
  authorName: string
  authorHandle: string
  authorCollege: string
  authorAvatarId?: string
  authorTone: AccentTone
  isCurrentUser?: boolean
  approachLabel: string
  content: string
  helpfulCount: number
  createdAt: string
}

export interface DoubtItem {
  id: string
  title: string
  description: string
  codeSnippet?: string
  subjectId: string
  subjectName: string
  topicId: string
  topicName: string
  levelTitle?: string
  authorName: string
  authorHandle: string
  authorCollege: string
  authorAvatarId?: string
  authorTone: AccentTone
  isCurrentUser: boolean
  createdAt: string
  tags: string[]
  trendingScore: number
  instantExplanation: InstantExplanation
  followUps: FollowUpMessage[]
  answers: CommunityAnswer[]
}

export interface AvatarItem {
  id: string
  name: string
  tagline: string
  rarity: 'Starter' | 'Rare' | 'Epic' | 'Legendary'
  priceXp: number
  tone: AccentTone
}

export interface StudentProfile {
  username: string
  displayName: string
  bio: string
  college: string
  branch: string
  academicYear: string
  selectedSubjects: string[]
  dailyGoalMinutes: number
  learningStyle: 'Visual & Interactive' | 'Problem-first' | 'Concise Notes'
  notifications: {
    streakReminders: boolean
    communityReplies: boolean
    leaderboardUpdates: boolean
    breakPrompt: boolean
  }
  privacy: {
    showOnGlobalLeaderboard: boolean
    showCollegeOnProfile: boolean
    allowFriendsComparison: boolean
  }
}

export interface ActivityEntry {
  id: string
  kind: 'level' | 'doubt' | 'answer' | 'avatar' | 'profile' | 'quest' | 'squad' | 'reward'
  title: string
  detail: string
  xpDelta?: number
  createdAt: string
}

export interface CompletedQuestEntry {
  id: string
  title: string
  subjectName: string
  xpEarned: number
  completedAt: string
}

export type QuestCategory = 'daily' | 'weekly' | 'mystery'

export type QuestMetric =
  | 'daily_levels_completed'
  | 'daily_quizzes_attempted'
  | 'daily_answers_submitted'
  | 'daily_doubts_asked'
  | 'daily_concepts_revised'
  | 'weekly_levels_completed'
  | 'weekly_streak_days'
  | 'weekly_answers_submitted'
  | 'weekly_helpful_given'
  | 'mystery_perfect_quiz'
  | 'mystery_dual_spark'
  | 'mystery_recall_and_help'

export interface QuestDefinition {
  id: string
  category: QuestCategory
  title: string
  description: string
  xpReward: number
  target: number
  tone: AccentTone
  iconName: string
  metric: QuestMetric
  ctaLabel: string
  ctaPath?: string
  opensRevision?: boolean
  clue?: string
}

export interface RevisionConcept {
  id: string
  subject: string
  topic: string
  title: string
  prompt: string
  takeaway: string
  tone: AccentTone
}

export interface DailyQuestState {
  /** Local calendar date key YYYY-MM-DD */
  dailyDateKey: string
  /** Local week start date key (Monday) YYYY-MM-DD */
  weeklyPeriodKey: string
  dailyCounters: {
    levelsCompletedIds: string[]
    quizzesAttemptedIds: string[]
    answersSubmittedIds: string[]
    doubtsAskedIds: string[]
    revisedConceptIds: string[]
    perfectQuizLevelIds: string[]
  }
  weeklyCounters: {
    levelsCompletedIds: string[]
    answersSubmittedIds: string[]
    helpfulAnswerIds: string[]
  }
  claimedDailyIds: string[]
  claimedWeeklyIds: string[]
  mysteryRevealed: boolean
  mysteryClaimed: boolean
}

export interface EntertainmentVideo {
  id: string
  title: string
  description: string
  category: 'Tech Stories' | 'Campus Life' | 'Career & Prep' | 'Quick Breaks'
  durationLabel: string
  accent: AccentTone
  isPlaceholder: boolean
  /** Replace with verified YouTube embed URL (e.g. https://www.youtube.com/embed/VIDEO_ID) when available. */
  youtubeEmbedUrl: string | null
  placeholderNote: string
}

export interface LeaderboardStudent {
  id: string
  name: string
  handle: string
  college: string
  avatarId?: string
  tone: AccentTone
  totalXp: number
  weeklyXp: number
  subjectXp: Record<string, number>
  isFriend: boolean
  isSameCollege: boolean
  rankDeltaGlobal: number
  rankDeltaWeekly: number
  isCurrentUser?: boolean
}

export interface AppState {
  profile: StudentProfile
  /** Current spendable XP balance (deducted on avatar purchases). */
  xp: number
  /** Lifetime earned XP (never decreases on shop purchases; drives level & leaderboard rankings). */
  lifetimeXp: number
  weeklyXp: number
  streakDays: number
  subjectXp: Record<string, number>
  levelProgress: Record<string, LevelProgressEntry>
  ownedAvatarIds: string[]
  selectedAvatarId: string
  doubts: DoubtItem[]
  savedAnswerIds: string[]
  helpfulAnswerIds: string[]
  activityLog: ActivityEntry[]
  completedQuests: CompletedQuestEntry[]
  questState: DailyQuestState
  squads: StudySquad[]
  squadInvitations: SquadInvitation[]
  rewardRedemptions: RewardRedemption[]
  activeUsageSeconds: number
  entertainmentUnlocked: boolean
  entertainmentPopupShown: boolean
}

export interface SquadMember {
  id: string
  name: string
  handle: string
  college: string
  role: 'Leader' | 'Member'
  avatarId?: string
  tone: AccentTone
  weeklyXpContribution: number
  isCurrentUser?: boolean
  isDemoAccount?: boolean
}

export interface SquadMessage {
  id: string
  authorName: string
  authorAvatarId?: string
  authorTone: AccentTone
  isCurrentUser?: boolean
  text: string
  kind: 'chat' | 'milestone'
  createdAt: string
}

export interface StudySquad {
  id: string
  name: string
  description: string
  avatarId: string
  tone: AccentTone
  subjectIds: string[]
  weeklyGoalXp: number
  isJoined: boolean
  members: SquadMember[]
  messages: SquadMessage[]
  createdAt: string
}

export interface SquadInvitation {
  id: string
  squadId: string
  squadName: string
  description: string
  subjectIds: string[]
  invitedBy: string
  avatarId: string
  tone: AccentTone
  memberCount: number
  status: 'pending' | 'accepted' | 'declined'
  createdAt: string
}

export type RewardCategory =
  | 'Profile Perks'
  | 'Learning Boosts'
  | 'Campus Demo'
  | 'Titles & Emblems'

export interface RewardItem {
  id: string
  title: string
  description: string
  category: RewardCategory
  costXp: number
  tone: AccentTone
  iconName: string
  minLevel?: number
  minStreak?: number
  isDemoReward: boolean
  demoNote: string
}

export interface RewardRedemption {
  id: string
  rewardId: string
  title: string
  category: RewardCategory
  costXp: number
  status: 'Redeemed (Demo)'
  redeemedAt: string
}
