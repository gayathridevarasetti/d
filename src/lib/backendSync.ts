import { api } from './apiClient'
import { makeLevelKey } from '@/config/constants'
import { createFreshQuestState } from '@/data/questsData'
import type {
  ActivityEntry,
  AppState,
  CommunityAnswer,
  DoubtItem,
  FollowUpMessage,
  LevelProgressEntry,
  RewardRedemption,
  SquadInvitation,
  SquadMember,
  SquadMessage,
  StudySquad,
} from '@/types/app'

/**
 * Fetches `/api/v1/bootstrap` from the Express + MySQL backend and maps
 * normalized database rows into the typed `AppState` structure.
 * Never invents XP balances or overrides server-authoritative values.
 */
export async function hydrateStateFromBackend(current: AppState): Promise<AppState> {
  const raw = await api.bootstrap()
  const u = (raw.user as Record<string, unknown> | null) ?? null
  if (!u) return current

  const currentUserId = Number(u.id)
  const levelProgressRows = (raw.levelProgress as Record<string, unknown>[]) ?? []
  const levelProgress: Record<string, LevelProgressEntry> = {}
  for (const row of levelProgressRows) {
    const key = makeLevelKey(
      String(row.subject_id),
      String(row.topic_id),
      String(row.level_slug),
    )
    levelProgress[key] = {
      completed: Boolean(row.completed),
      stars: Number(row.best_stars ?? 0),
      bestScore: Number(row.best_score ?? 0),
      totalQuestions: Number(row.total_questions ?? 0),
      completedAt: String(row.updated_at ?? new Date().toISOString()),
    }
  }

  const answerRows = (raw.answers as Record<string, unknown>[]) ?? []
  const answersByDoubt = new Map<string, CommunityAnswer[]>()
  for (const a of answerRows) {
    const doubtKey = String(a.doubt_id)
    const list = answersByDoubt.get(doubtKey) ?? []
    list.push({
      id: String(a.id),
      authorName: String(a.display_name ?? a.username ?? 'Student'),
      authorHandle: `@${String(a.username ?? 'student')}`,
      authorCollege: String(a.college ?? ''),
      authorAvatarId: a.selected_avatar_id ? String(a.selected_avatar_id) : undefined,
      authorTone: Number(a.user_id) === currentUserId ? 'primary' : 'secondary',
      isCurrentUser: Number(a.user_id) === currentUserId,
      approachLabel: String(a.approach_label ?? 'Alternative View'),
      content: String(a.content ?? ''),
      helpfulCount: Number(a.helpful_count ?? 0),
      createdAt: String(a.created_at ?? new Date().toISOString()),
    })
    answersByDoubt.set(doubtKey, list)
  }

  const followUpRows = (raw.followUps as Record<string, unknown>[]) ?? []
  const followUpsByDoubt = new Map<string, FollowUpMessage[]>()
  for (const f of followUpRows) {
    const doubtKey = String(f.doubt_id)
    const list = followUpsByDoubt.get(doubtKey) ?? []
    list.push({
      id: String(f.id),
      role: f.role === 'instant' ? 'instant' : 'student',
      text: String(f.message_text ?? ''),
      createdAt: String(f.created_at ?? new Date().toISOString()),
    })
    followUpsByDoubt.set(doubtKey, list)
  }

  const doubtRows = (raw.doubts as Record<string, unknown>[]) ?? []
  const doubts: DoubtItem[] = doubtRows.map((d) => {
    let takeaways: string[] = []
    try {
      takeaways =
        typeof d.instant_takeaways_json === 'string'
          ? (JSON.parse(d.instant_takeaways_json) as string[])
          : Array.isArray(d.instant_takeaways_json)
            ? (d.instant_takeaways_json as string[])
            : []
    } catch {
      takeaways = []
    }
    const doubtKey = String(d.id)
    const isMine = Number(d.user_id) === currentUserId

    return {
      id: doubtKey,
      title: String(d.title ?? ''),
      description: String(d.description ?? ''),
      codeSnippet: d.code_snippet ? String(d.code_snippet) : undefined,
      subjectId: String(d.subject_id ?? ''),
      subjectName: String(d.subject_name ?? d.subject_id ?? ''),
      topicId: String(d.topic_id ?? ''),
      topicName: String(d.topic_name ?? d.topic_id ?? ''),
      levelTitle: d.level_title ? String(d.level_title) : undefined,
      authorName: String(d.display_name ?? d.username ?? 'Student'),
      authorHandle: `@${String(d.username ?? 'student')}`,
      authorCollege: String(d.college ?? ''),
      authorAvatarId: d.selected_avatar_id ? String(d.selected_avatar_id) : undefined,
      authorTone: isMine ? 'primary' : 'secondary',
      isCurrentUser: isMine,
      createdAt: String(d.created_at ?? new Date().toISOString()),
      tags: [String(d.subject_id ?? ''), String(d.topic_id ?? '')].filter(Boolean),
      trendingScore: Number(d.trending_score ?? 60),
      instantExplanation: {
        summary: String(d.instant_summary ?? ''),
        keyTakeaways: takeaways,
        exampleTip: String(d.instant_tip ?? ''),
        sourceLabel: 'Instant Preview Explanation (Demo Mock)',
      },
      followUps: followUpsByDoubt.get(doubtKey) ?? [],
      answers: answersByDoubt.get(doubtKey) ?? [],
    }
  })

  const squadSubjectRows = (raw.squadSubjects as Record<string, unknown>[]) ?? []
  const squadSubjectsMap = new Map<string, string[]>()
  for (const ss of squadSubjectRows) {
    const key = String(ss.squad_id)
    const list = squadSubjectsMap.get(key) ?? []
    list.push(String(ss.subject_id))
    squadSubjectsMap.set(key, list)
  }

  const squadMemberRows = (raw.squadMembers as Record<string, unknown>[]) ?? []
  const squadMembersMap = new Map<string, SquadMember[]>()
  for (const sm of squadMemberRows) {
    if (Number(sm.user_id) === currentUserId) continue // UI prepends live current user row
    const key = String(sm.squad_id)
    const list = squadMembersMap.get(key) ?? []
    list.push({
      id: String(sm.user_id),
      name: String(sm.display_name ?? sm.username ?? 'Student'),
      handle: `@${String(sm.username ?? 'student')}`,
      college: String(sm.college ?? ''),
      role: sm.role === 'Leader' ? 'Leader' : 'Member',
      avatarId: sm.selected_avatar_id ? String(sm.selected_avatar_id) : undefined,
      tone: 'secondary',
      weeklyXpContribution: Number(sm.weekly_xp_contribution ?? 0),
      isDemoAccount: Boolean(sm.is_demo_account),
    })
    squadMembersMap.set(key, list)
  }

  const squadMessageRows = (raw.squadMessages as Record<string, unknown>[]) ?? []
  const squadMessagesMap = new Map<string, SquadMessage[]>()
  for (const m of squadMessageRows) {
    const key = String(m.squad_id)
    const list = squadMessagesMap.get(key) ?? []
    list.push({
      id: String(m.id),
      authorName: String(m.display_name ?? 'Student'),
      authorAvatarId: m.selected_avatar_id ? String(m.selected_avatar_id) : undefined,
      authorTone: Number(m.user_id) === currentUserId ? 'primary' : 'secondary',
      isCurrentUser: Number(m.user_id) === currentUserId,
      text: String(m.message_text ?? ''),
      kind: m.kind === 'milestone' ? 'milestone' : 'chat',
      createdAt: String(m.created_at ?? new Date().toISOString()),
    })
    squadMessagesMap.set(key, list)
  }

  const squadRows = (raw.squads as Record<string, unknown>[]) ?? []
  const squads: StudySquad[] = squadRows.map((s) => {
    const key = String(s.id)
    return {
      id: key,
      name: String(s.name ?? ''),
      description: String(s.description ?? ''),
      avatarId: String(s.avatar_id ?? 'orbit-spark'),
      tone: (s.tone as StudySquad['tone']) ?? 'primary',
      subjectIds: squadSubjectsMap.get(key) ?? ['dsa'],
      weeklyGoalXp: Number(s.weekly_goal_xp ?? 1200),
      isJoined: Boolean(s.is_joined),
      members: squadMembersMap.get(key) ?? [],
      messages: squadMessagesMap.get(key) ?? [],
      createdAt: String(s.created_at ?? new Date().toISOString()),
    }
  })

  const inviteRows = (raw.squadInvitations as Record<string, unknown>[]) ?? []
  const squadInvitations: SquadInvitation[] = inviteRows.map((inv) => ({
    id: String(inv.id),
    squadId: String(inv.squad_id),
    squadName: String(inv.squad_name ?? ''),
    description: String(inv.description ?? ''),
    subjectIds: squadSubjectsMap.get(String(inv.squad_id)) ?? [],
    invitedBy: String(inv.invited_by ?? 'Member'),
    avatarId: String(inv.avatar_id ?? 'orbit-spark'),
    tone: (inv.tone as SquadInvitation['tone']) ?? 'secondary',
    memberCount: (squadMembersMap.get(String(inv.squad_id))?.length ?? 0) + 1,
    status: (inv.status as SquadInvitation['status']) ?? 'pending',
    createdAt: String(inv.created_at ?? new Date().toISOString()),
  }))

  const redemptionRows = (raw.rewardRedemptions as Record<string, unknown>[]) ?? []
  const rewardRedemptions: RewardRedemption[] = redemptionRows.map((r) => ({
    id: String(r.id),
    rewardId: String(r.reward_id),
    title: String(r.title ?? ''),
    category: (r.category as RewardRedemption['category']) ?? 'Profile Perks',
    costXp: Number(r.xp_cost ?? 0),
    status: 'Redeemed (Demo)',
    redeemedAt: String(r.redeemed_at ?? new Date().toISOString()),
  }))

  const activityRows = (raw.activityLog as Record<string, unknown>[]) ?? []
  const activityLog: ActivityEntry[] = activityRows.map((a) => ({
    id: String(a.id),
    kind: (a.kind as ActivityEntry['kind']) ?? 'quest',
    title: String(a.title ?? ''),
    detail: String(a.detail ?? ''),
    xpDelta: a.xp_delta === null || a.xp_delta === undefined ? undefined : Number(a.xp_delta),
    createdAt: String(a.created_at ?? new Date().toISOString()),
  }))

  const questState = createFreshQuestState()
  questState.dailyDateKey = String(raw.todayKey ?? questState.dailyDateKey)
  questState.weeklyPeriodKey = String(raw.weekKey ?? questState.weeklyPeriodKey)

  const questRows = (raw.quests as Record<string, unknown>[]) ?? []
  for (const q of questRows) {
    const qid = String(q.id)
    const claimed = Boolean(q.is_claimed)
    if (q.category === 'daily' && claimed) questState.claimedDailyIds.push(qid)
    if (q.category === 'weekly' && claimed) questState.claimedWeeklyIds.push(qid)
    if (q.category === 'mystery') {
      questState.mysteryRevealed = Boolean(q.is_revealed)
      questState.mysteryClaimed = claimed
    }
  }

  return {
    ...current,
    profile: {
      username: String(u.username ?? current.profile.username),
      displayName: String(u.display_name ?? current.profile.displayName),
      bio: String(u.bio ?? ''),
      college: String(u.college ?? ''),
      branch: String(u.branch ?? ''),
      academicYear: String(u.academic_year ?? ''),
      selectedSubjects:
        Array.isArray(raw.selectedSubjects) && raw.selectedSubjects.length > 0
          ? (raw.selectedSubjects as string[])
          : current.profile.selectedSubjects,
      dailyGoalMinutes: Number(u.daily_goal_minutes ?? 15),
      learningStyle: (u.learning_style as AppState['profile']['learningStyle']) ?? 'Visual & Interactive',
      notifications: {
        streakReminders: Boolean(u.notify_streak ?? true),
        communityReplies: Boolean(u.notify_replies ?? true),
        leaderboardUpdates: Boolean(u.notify_leaderboard ?? false),
        breakPrompt: Boolean(u.notify_break_prompt ?? true),
      },
      privacy: {
        showOnGlobalLeaderboard: Boolean(u.privacy_global_leaderboard ?? true),
        showCollegeOnProfile: Boolean(u.privacy_show_college ?? true),
        allowFriendsComparison: Boolean(u.privacy_friends_comparison ?? true),
      },
    },
    xp: Number(u.spendable_xp ?? 0),
    lifetimeXp: Number(u.lifetime_xp ?? 0),
    weeklyXp: Number(u.weekly_xp ?? 0),
    streakDays: Number(u.streak_days ?? 0),
    subjectXp: (raw.subjectXp as Record<string, number>) ?? {},
    levelProgress,
    ownedAvatarIds:
      Array.isArray(raw.ownedAvatarIds) && raw.ownedAvatarIds.length > 0
        ? (raw.ownedAvatarIds as string[])
        : ['orbit-spark', 'prism-node'],
    selectedAvatarId: String(u.selected_avatar_id ?? 'orbit-spark'),
    doubts,
    savedAnswerIds: (raw.savedAnswerIds as string[]) ?? [],
    helpfulAnswerIds: (raw.helpfulAnswerIds as string[]) ?? [],
    squads,
    squadInvitations,
    rewardRedemptions,
    activityLog,
    questState,
    // Keep the Entertainment active usage timer intact across authentication & reloads
  }
}
