import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  ENTERTAINMENT_UNLOCK_SECONDS,
  STORAGE_KEY,
  XP_REWARDS,
  makeLevelKey,
} from '@/config/constants'
import { AVATAR_CATALOG } from '@/data/avatars'
import {
  INITIAL_DOUBTS,
  buildMockFollowUpReply,
  buildMockInstantExplanation,
} from '@/data/communityData'
import {
  computeQuestProgress,
  createFreshQuestState,
  getAllActiveQuests,
  isQuestClaimed,
  reconcileQuestPeriods,
} from '@/data/questsData'
import { INITIAL_SQUAD_INVITATIONS, INITIAL_SQUADS } from '@/data/squadsData'
import { REWARD_CATALOG } from '@/data/rewardsData'
import { xpToLevel } from '@/config/constants'
import { api, ApiClientError } from '@/lib/apiClient'
import { hydrateStateFromBackend } from '@/lib/backendSync'
import { useAuth } from './AuthContext'
import type {
  ActivityEntry,
  AppState,
  CommunityAnswer,
  DoubtItem,
  StudentProfile,
  StudySquad,
} from '@/types/app'

function addUnique(list: string[], id: string): string[] {
  return list.includes(id) ? list : [...list, id]
}

const agoIso = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString()

function createInitialState(): AppState {
  return {
    profile: {
      username: 'aarav_quest',
      displayName: 'Aarav Sharma',
      bio: 'B.Tech CSE student turning five-minute breaks into sharper problem-solving instincts.',
      college: 'VIT Vellore',
      branch: 'Computer Science & Engineering',
      academicYear: '3rd Year',
      selectedSubjects: ['dsa', 'os', 'dbms', 'cn', 'maths', 'aiml'],
      dailyGoalMinutes: 15,
      learningStyle: 'Visual & Interactive',
      notifications: {
        streakReminders: true,
        communityReplies: true,
        leaderboardUpdates: false,
        breakPrompt: true,
      },
      privacy: {
        showOnGlobalLeaderboard: true,
        showCollegeOnProfile: true,
        allowFriendsComparison: true,
      },
    },
    xp: 1240,
    lifetimeXp: 1240,
    weeklyXp: 340,
    streakDays: 7,
    subjectXp: {
      dsa: 520,
      os: 210,
      dbms: 240,
      cn: 140,
      maths: 80,
      aiml: 50,
    },
    // Pre-seed Levels 1 & 2 of DSA -> Arrays completed so the map immediately showcases COMPLETED, CURRENT UNLOCKED (lvl-3), and LOCKED (lvl-4..10).
    levelProgress: {
      [makeLevelKey('dsa', 'arrays', 'lvl-1')]: {
        completed: true,
        stars: 3,
        bestScore: 2,
        totalQuestions: 2,
        completedAt: agoIso(2800),
      },
      [makeLevelKey('dsa', 'arrays', 'lvl-2')]: {
        completed: true,
        stars: 2,
        bestScore: 2,
        totalQuestions: 2,
        completedAt: agoIso(1440),
      },
    },
    ownedAvatarIds: ['orbit-spark', 'prism-node'],
    selectedAvatarId: 'orbit-spark',
    doubts: INITIAL_DOUBTS,
    savedAnswerIds: ['ans-101-1'],
    helpfulAnswerIds: ['ans-102-1'],
    activityLog: [
      {
        id: 'act-1',
        kind: 'level',
        title: 'Completed Arrays · Level 2',
        detail: 'Traversal & Invariants (2 stars earned)',
        xpDelta: 80,
        createdAt: agoIso(1440),
      },
      {
        id: 'act-2',
        kind: 'level',
        title: 'Completed Arrays · Level 1',
        detail: 'Memory & Contiguous Blocks (3 stars earned)',
        xpDelta: 100,
        createdAt: agoIso(2800),
      },
      {
        id: 'act-3',
        kind: 'quest',
        title: 'Daily Streak Extended',
        detail: 'Reached a 7-day learning cadence',
        createdAt: agoIso(1420),
      },
    ],
    completedQuests: [
      {
        id: 'q-1',
        title: 'Memory & Contiguous Blocks',
        subjectName: 'DSA · Arrays',
        xpEarned: 100,
        completedAt: agoIso(2800),
      },
      {
        id: 'q-2',
        title: 'Traversal & Invariants',
        subjectName: 'DSA · Arrays',
        xpEarned: 80,
        completedAt: agoIso(1440),
      },
    ],
    questState: createFreshQuestState(),
    squads: INITIAL_SQUADS,
    squadInvitations: INITIAL_SQUAD_INVITATIONS,
    rewardRedemptions: [],
    activeUsageSeconds: 0,
    entertainmentUnlocked: false,
    entertainmentPopupShown: false,
  }
}

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    const base = createInitialState()
    const rawQuestState = parsed.questState ?? createFreshQuestState()
    const { next: reconciledQuestState } = reconcileQuestPeriods({
      ...createFreshQuestState(),
      ...rawQuestState,
      dailyCounters: {
        ...createFreshQuestState().dailyCounters,
        ...(rawQuestState.dailyCounters ?? {}),
      },
      weeklyCounters: {
        ...createFreshQuestState().weeklyCounters,
        ...(rawQuestState.weeklyCounters ?? {}),
      },
    })
    return {
      ...base,
      ...parsed,
      lifetimeXp: parsed.lifetimeXp ?? parsed.xp ?? base.lifetimeXp,
      questState: reconciledQuestState,
      squads: Array.isArray(parsed.squads) && parsed.squads.length > 0 ? parsed.squads : base.squads,
      squadInvitations: Array.isArray(parsed.squadInvitations)
        ? parsed.squadInvitations
        : base.squadInvitations,
      rewardRedemptions: Array.isArray(parsed.rewardRedemptions) ? parsed.rewardRedemptions : [],
      profile: {
        ...base.profile,
        ...(parsed.profile ?? {}),
        notifications: {
          ...base.profile.notifications,
          ...(parsed.profile?.notifications ?? {}),
        },
        privacy: {
          ...base.profile.privacy,
          ...(parsed.profile?.privacy ?? {}),
        },
      },
      subjectXp: {
        ...base.subjectXp,
        ...(parsed.subjectXp ?? {}),
      },
    }
  } catch {
    return createInitialState()
  }
}

interface CompleteLevelInput {
  subjectId: string
  subjectName: string
  topicId: string
  topicName: string
  levelId: string
  levelNumber: number
  levelTitle: string
  score: number
  totalQuestions: number
  xpReward: number
  /** Selected option index per question, in question order — sent to server for authoritative grading. */
  selectedAnswerIndices?: number[]
}

interface CompleteLevelResult {
  stars: number
  xpAwarded: number
  isFirstClear: boolean
  score: number
}

interface SubmitDoubtInput {
  title: string
  description: string
  codeSnippet?: string
  subjectId: string
  subjectName: string
  topicId: string
  topicName: string
  levelTitle?: string
  tags?: string[]
}

interface SubmitAnswerInput {
  doubtId: string
  approachLabel: string
  content: string
}

interface SubmitDoubtResult {
  doubt: DoubtItem
  isDuplicate: boolean
  xpAwarded: number
}

interface SubmitAnswerResult {
  answer: CommunityAnswer
  xpAwarded: number
}

interface AppStateContextValue {
  state: AppState
  unlockPopupOpen: boolean
  dismissUnlockPopup: () => void
  completeLevel: (input: CompleteLevelInput) => Promise<CompleteLevelResult>
  submitDoubt: (input: SubmitDoubtInput) => Promise<DoubtItem>
  submitDoubtChecked: (input: SubmitDoubtInput) => Promise<SubmitDoubtResult>
  addFollowUp: (doubtId: string, text: string) => Promise<void>
  submitCommunityAnswer: (input: SubmitAnswerInput) => Promise<CommunityAnswer>
  submitCommunityAnswerChecked: (input: SubmitAnswerInput) => Promise<SubmitAnswerResult>
  toggleHelpfulAnswer: (doubtId: string, answerId: string) => void
  toggleSavedAnswer: (answerId: string) => void
  purchaseAvatar: (avatarId: string) => { ok: boolean; reason?: string }
  selectAvatar: (avatarId: string) => void
  updateProfile: (updates: Partial<StudentProfile>) => void
  toggleSelectedSubject: (subjectId: string) => void
  claimQuestReward: (questId: string) => { ok: boolean; xpAwarded?: number; reason?: string }
  revealMysteryQuest: () => void
  markConceptRevised: (conceptId: string) => void
  createSquad: (input: {
    name: string
    description: string
    subjectIds: string[]
    avatarId: string
    weeklyGoalXp: number
  }) => StudySquad
  joinSquad: (squadId: string) => void
  leaveSquad: (squadId: string) => void
  postSquadMessage: (squadId: string, text: string) => void
  updateSquadWeeklyGoal: (squadId: string, weeklyGoalXp: number) => void
  respondSquadInvitation: (invitationId: string, accept: boolean) => void
  redeemReward: (rewardId: string) => { ok: boolean; reason?: string }
  resetDemoProgress: () => void
  refreshFromServer: () => Promise<void>
  isBackendSynced: boolean
  isHydrating: boolean
  remainingEntertainmentSeconds: number
}

const AppStateContext = createContext<AppStateContextValue | null>(null)

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const { authStatus } = useAuth()
  const [state, setState] = useState<AppState>(() => loadInitialState())
  const [unlockPopupOpen, setUnlockPopupOpen] = useState(false)
  const [isHydrating, setIsHydrating] = useState(false)
  const isBackendSynced = authStatus === 'authenticated'

  const refreshFromServer = useCallback(async () => {
    if (!isBackendSynced) return
    setIsHydrating(true)
    try {
      const hydrated = await hydrateStateFromBackend(state)
      setState((prev) => ({
        ...hydrated,
        activeUsageSeconds: prev.activeUsageSeconds,
        entertainmentUnlocked: prev.entertainmentUnlocked,
        entertainmentPopupShown: prev.entertainmentPopupShown,
      }))
    } catch (err) {
      console.error('[st.QUEST] Failed to hydrate from MySQL API:', err)
    } finally {
      setIsHydrating(false)
    }
  }, [isBackendSynced, state])

  // Hydrate real MySQL state whenever a user completes HTTP-only cookie login/session restore
  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let cancelled = false
    setIsHydrating(true)
    hydrateStateFromBackend(state)
      .then((hydrated) => {
        if (cancelled) return
        setState((prev) => ({
          ...hydrated,
          activeUsageSeconds: prev.activeUsageSeconds,
          entertainmentUnlocked: prev.entertainmentUnlocked,
          entertainmentPopupShown: prev.entertainmentPopupShown,
        }))
      })
      .catch((err) => {
        if (!cancelled) console.error('[st.QUEST] Bootstrap failed:', err)
      })
      .finally(() => {
        if (!cancelled) setIsHydrating(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authStatus])

  // Prevent stale authenticated data from flashing across accounts on logout/switch
  useEffect(() => {
    if (authStatus === 'unauthenticated') {
      setState((prev) => {
        const fresh = loadInitialState()
        return {
          ...fresh,
          activeUsageSeconds: prev.activeUsageSeconds,
          entertainmentUnlocked: prev.entertainmentUnlocked,
          entertainmentPopupShown: prev.entertainmentPopupShown,
        }
      })
    }
  }, [authStatus])

  // Persist localStorage ONLY when explicitly running Offline Demo mode
  // (never store private MySQL user data permanently in localStorage!)
  useEffect(() => {
    if (authStatus !== 'offline-demo') return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [state, authStatus])

  // Active foreground usage timer for the 5-minute Entertainment unlock
  useEffect(() => {
    if (state.entertainmentUnlocked) return

    const timerId = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return

      setState((prev) => {
        if (prev.entertainmentUnlocked) return prev
        const nextSeconds = prev.activeUsageSeconds + 1
        if (nextSeconds >= ENTERTAINMENT_UNLOCK_SECONDS) {
          return {
            ...prev,
            activeUsageSeconds: ENTERTAINMENT_UNLOCK_SECONDS,
            entertainmentUnlocked: true,
          }
        }
        return {
          ...prev,
          activeUsageSeconds: nextSeconds,
        }
      })
    }, 1000)

    return () => window.clearInterval(timerId)
  }, [state.entertainmentUnlocked])

  // Trigger the celebration popup exactly once when threshold is crossed
  useEffect(() => {
    if (state.entertainmentUnlocked && !state.entertainmentPopupShown) {
      setUnlockPopupOpen(true)
      setState((prev) => ({
        ...prev,
        entertainmentPopupShown: true,
      }))
    }
  }, [state.entertainmentUnlocked, state.entertainmentPopupShown])

  // Check calendar day / Monday-week boundaries for Daily & Weekly quest resets (never touches lifetimeXp)
  useEffect(() => {
    const checkReset = () => {
      setState((prev) => {
        const { next, dailyReset, weeklyReset } = reconcileQuestPeriods(prev.questState)
        if (!dailyReset && !weeklyReset) return prev
        return {
          ...prev,
          questState: next,
        }
      })
    }

    const intervalId = window.setInterval(checkReset, 60000)
    document.addEventListener('visibilitychange', checkReset)
    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', checkReset)
    }
  }, [])

  const dismissUnlockPopup = useCallback(() => {
    setUnlockPopupOpen(false)
  }, [])

  const pushActivity = (
    current: ActivityEntry[],
    entry: Omit<ActivityEntry, 'id' | 'createdAt'>,
  ): ActivityEntry[] => [
    {
      ...entry,
      id: makeId('act'),
      createdAt: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 24)

  const completeLevel = useCallback(
    async (input: CompleteLevelInput): Promise<CompleteLevelResult> => {
      const key = makeLevelKey(input.subjectId, input.topicId, input.levelId)
      const existing = state.levelProgress[key]
      const isFirstClear = !existing?.completed

      // Authenticated mode: resolve frontend slug (e.g. "lvl-1") to real MySQL learning_levels.id
      // and wait for authoritative server-side grading & XP ledger update.
      if (isBackendSynced) {
        const { levels } = await api.arena.levels(input.subjectId, input.topicId)
        const matched = levels.find(
          (row) =>
            String(row.level_slug) === input.levelId ||
            Number(row.level_number) === input.levelNumber,
        )
        if (!matched || !matched.id) {
          throw new Error(
            `This level (${input.subjectName} · ${input.topicName} · ${input.levelId}) is not seeded in MySQL yet.`,
          )
        }
        const dbLevelId = Number(matched.id)
        const answers = input.selectedAnswerIndices ?? []
        const serverRes = await api.arena.submitAttempt(dbLevelId, answers)
        await refreshFromServer()
        return {
          stars: serverRes.stars,
          xpAwarded: serverRes.xpAwarded,
          score: serverRes.score,
          isFirstClear,
        }
      }

      // Offline Demo Mode: preserve exact existing local state calculation
      const ratio = input.totalQuestions > 0 ? input.score / input.totalQuestions : 0
      const stars = ratio >= 1 ? 3 : ratio >= 0.5 ? 2 : 1
      const bestStars = existing ? Math.max(existing.stars, stars) : stars
      const bestScore = existing ? Math.max(existing.bestScore, input.score) : input.score
      const starDelta = existing ? Math.max(0, stars - existing.stars) : stars

      const xpAwarded = isFirstClear
        ? input.xpReward + starDelta * XP_REWARDS.STAR_BONUS
        : starDelta * XP_REWARDS.STAR_BONUS

      const completedAt = new Date().toISOString()

      setState((prev) => {
        const nextSubjectXp = {
          ...prev.subjectXp,
          [input.subjectId]: (prev.subjectXp[input.subjectId] ?? 0) + xpAwarded,
        }

        const nextQuests = isFirstClear
          ? [
              {
                id: makeId('quest'),
                title: input.levelTitle,
                subjectName: `${input.subjectName} · ${input.topicName}`,
                xpEarned: xpAwarded,
                completedAt,
              },
              ...prev.completedQuests,
            ].slice(0, 20)
          : prev.completedQuests

        return {
          ...prev,
          xp: prev.xp + xpAwarded,
          lifetimeXp: prev.lifetimeXp + xpAwarded,
          weeklyXp: prev.weeklyXp + xpAwarded,
          subjectXp: nextSubjectXp,
          levelProgress: {
            ...prev.levelProgress,
            [key]: {
              completed: true,
              stars: bestStars,
              bestScore,
              totalQuestions: input.totalQuestions,
              completedAt,
            },
          },
          completedQuests: nextQuests,
          questState: {
            ...prev.questState,
            dailyCounters: {
              ...prev.questState.dailyCounters,
              levelsCompletedIds: addUnique(prev.questState.dailyCounters.levelsCompletedIds, key),
              quizzesAttemptedIds: addUnique(prev.questState.dailyCounters.quizzesAttemptedIds, key),
              perfectQuizLevelIds:
                input.score === input.totalQuestions && input.totalQuestions > 0
                  ? addUnique(prev.questState.dailyCounters.perfectQuizLevelIds, key)
                  : prev.questState.dailyCounters.perfectQuizLevelIds,
            },
            weeklyCounters: {
              ...prev.questState.weeklyCounters,
              levelsCompletedIds: addUnique(prev.questState.weeklyCounters.levelsCompletedIds, key),
            },
          },
          activityLog: pushActivity(prev.activityLog, {
            kind: 'level',
            title: isFirstClear
              ? `Completed ${input.topicName} · Level ${input.levelNumber}`
              : `Replayed ${input.topicName} · Level ${input.levelNumber}`,
            detail: `${input.levelTitle} (${stars} star${stars === 1 ? '' : 's'})`,
            xpDelta: xpAwarded > 0 ? xpAwarded : undefined,
          }),
        }
      })

      return { stars, xpAwarded, isFirstClear, score: input.score }
    },
    [isBackendSynced, refreshFromServer, state.levelProgress],
  )

  const submitDoubtChecked = useCallback(
    async (input: SubmitDoubtInput): Promise<SubmitDoubtResult> => {
      const normalizedTitle = input.title.trim().toLowerCase()

      // Authenticated mode: persist strictly to MySQL first before committing UI state
      if (isBackendSynced) {
        try {
          const res = await api.doubts.create({
            subjectId: input.subjectId,
            topicId: input.topicId,
            title: input.title.trim(),
            description: input.description.trim(),
            codeSnippet: input.codeSnippet?.trim() || undefined,
          })
          await refreshFromServer()
          const created: DoubtItem = {
            id: String(res.id),
            title: input.title.trim(),
            description: input.description.trim(),
            codeSnippet: input.codeSnippet?.trim() || undefined,
            subjectId: input.subjectId,
            subjectName: input.subjectName,
            topicId: input.topicId,
            topicName: input.topicName,
            levelTitle: input.levelTitle,
            authorName: state.profile.displayName,
            authorHandle: `@${state.profile.username}`,
            authorCollege: state.profile.college,
            authorAvatarId: state.selectedAvatarId,
            authorTone: 'primary',
            isCurrentUser: true,
            createdAt: new Date().toISOString(),
            tags: input.tags ?? [input.subjectId, input.topicId],
            trendingScore: 60,
            instantExplanation: {
              summary: res.instantExplanation.summary,
              keyTakeaways: res.instantExplanation.takeaways,
              exampleTip: res.instantExplanation.tip,
              sourceLabel: 'Instant Preview Explanation (Demo Mock)',
            },
            followUps: [],
            answers: [],
          }
          return { doubt: created, isDuplicate: false, xpAwarded: res.xpAwarded }
        } catch (err) {
          if (err instanceof ApiClientError && err.code === 'DUPLICATE_DOUBT') {
            const details = err.details as { existingDoubtId?: number } | undefined
            const existingId = details?.existingDoubtId ? String(details.existingDoubtId) : undefined
            const existing =
              (existingId ? state.doubts.find((d) => d.id === existingId) : undefined) ??
              state.doubts.find(
                (d) =>
                  d.isCurrentUser &&
                  d.subjectId === input.subjectId &&
                  d.topicId === input.topicId &&
                  d.title.trim().toLowerCase() === normalizedTitle,
              )
            if (existing) {
              return { doubt: existing, isDuplicate: true, xpAwarded: 0 }
            }
          }
          throw err
        }
      }

      // Offline Demo Mode
      const duplicate = state.doubts.find(
        (d) =>
          d.isCurrentUser &&
          d.subjectId === input.subjectId &&
          d.topicId === input.topicId &&
          d.title.trim().toLowerCase() === normalizedTitle,
      )
      if (duplicate) {
        return { doubt: duplicate, isDuplicate: true, xpAwarded: 0 }
      }

      const now = new Date().toISOString()
      const instantExplanation = buildMockInstantExplanation(
        `${input.title} ${input.description}`,
        input.subjectName,
        input.topicName,
      )

      const trimmedSnippet = input.codeSnippet?.trim()
      const created: DoubtItem = {
        id: makeId('doubt'),
        title: input.title.trim(),
        description: input.description.trim(),
        codeSnippet: trimmedSnippet ? trimmedSnippet : undefined,
        subjectId: input.subjectId,
        subjectName: input.subjectName,
        topicId: input.topicId,
        topicName: input.topicName,
        levelTitle: input.levelTitle,
        authorName: state.profile.displayName,
        authorHandle: `@${state.profile.username}`,
        authorCollege: state.profile.college,
        authorAvatarId: state.selectedAvatarId,
        authorTone: 'primary',
        isCurrentUser: true,
        createdAt: now,
        tags: input.tags ?? [input.topicName.toLowerCase().replace(/\s+/g, '-')],
        trendingScore: 60,
        instantExplanation,
        followUps: [],
        answers: [],
      }

      setState((prev) => {
        const existsInPrev = prev.doubts.some(
          (d) =>
            d.isCurrentUser &&
            d.subjectId === input.subjectId &&
            d.topicId === input.topicId &&
            d.title.trim().toLowerCase() === normalizedTitle,
        )
        if (existsInPrev) return prev

        return {
          ...prev,
          xp: prev.xp + XP_REWARDS.POST_DOUBT,
          lifetimeXp: prev.lifetimeXp + XP_REWARDS.POST_DOUBT,
          weeklyXp: prev.weeklyXp + XP_REWARDS.POST_DOUBT,
          subjectXp: {
            ...prev.subjectXp,
            [input.subjectId]: (prev.subjectXp[input.subjectId] ?? 0) + XP_REWARDS.POST_DOUBT,
          },
          doubts: [created, ...prev.doubts],
          questState: {
            ...prev.questState,
            dailyCounters: {
              ...prev.questState.dailyCounters,
              doubtsAskedIds: addUnique(prev.questState.dailyCounters.doubtsAskedIds, created.id),
            },
          },
          activityLog: pushActivity(prev.activityLog, {
            kind: 'doubt',
            title: `Asked a doubt in ${input.topicName}`,
            detail: created.title,
            xpDelta: XP_REWARDS.POST_DOUBT,
          }),
        }
      })

      return { doubt: created, isDuplicate: false, xpAwarded: XP_REWARDS.POST_DOUBT }
    },
    [
      isBackendSynced,
      refreshFromServer,
      state.doubts,
      state.profile.college,
      state.profile.displayName,
      state.profile.username,
      state.selectedAvatarId,
    ],
  )

  const submitDoubt = useCallback(
    async (input: SubmitDoubtInput): Promise<DoubtItem> => (await submitDoubtChecked(input)).doubt,
    [submitDoubtChecked],
  )

  const addFollowUp = useCallback(
    async (doubtId: string, text: string): Promise<void> => {
      const trimmed = text.trim()
      if (!trimmed) return

      // Authenticated mode: persist both student follow-up and mock reply in MySQL first
      if (isBackendSynced) {
        if (!/^\d+$/.test(doubtId)) {
          throw new Error('Cannot post follow-up: doubt record is not synced with MySQL.')
        }
        await api.doubts.followUp(doubtId, trimmed)
        await refreshFromServer()
        return
      }

      // Offline Demo Mode
      setState((prev) => {
        const target = prev.doubts.find((d) => d.id === doubtId)
        if (!target) return prev

        const now = new Date().toISOString()
        const studentMsg = {
          id: makeId('fu'),
          role: 'student' as const,
          text: trimmed,
          createdAt: now,
        }
        const replyMsg = {
          id: makeId('fu'),
          role: 'instant' as const,
          text: buildMockFollowUpReply(trimmed, target.topicName),
          createdAt: new Date(Date.now() + 200).toISOString(),
        }

        return {
          ...prev,
          doubts: prev.doubts.map((doubt) =>
            doubt.id === doubtId
              ? { ...doubt, followUps: [...doubt.followUps, studentMsg, replyMsg] }
              : doubt,
          ),
        }
      })
    },
    [isBackendSynced, refreshFromServer],
  )

  const submitCommunityAnswerChecked = useCallback(
    async (input: SubmitAnswerInput): Promise<SubmitAnswerResult> => {
      // Authenticated mode: submit directly to MySQL and await server XP calculation
      if (isBackendSynced) {
        if (!/^\d+$/.test(input.doubtId)) {
          throw new Error('Cannot submit answer: doubt record is not synced with MySQL.')
        }
        const res = await api.doubts.answer(input.doubtId, {
          approachLabel: input.approachLabel.trim() || 'Alternative View',
          content: input.content.trim(),
        })
        await refreshFromServer()
        return {
          answer: {
            id: String(res.id),
            authorName: state.profile.displayName,
            authorHandle: `@${state.profile.username}`,
            authorCollege: state.profile.college,
            authorAvatarId: state.selectedAvatarId,
            authorTone: 'primary',
            isCurrentUser: true,
            approachLabel: input.approachLabel.trim() || 'Alternative View',
            content: input.content.trim(),
            helpfulCount: 0,
            createdAt: new Date().toISOString(),
          },
          xpAwarded: res.xpAwarded,
        }
      }

      // Offline Demo Mode
      const targetSnapshot = state.doubts.find((d) => d.id === input.doubtId)
      const alreadyAnsweredByUser = Boolean(
        targetSnapshot?.answers.some((a) => a.isCurrentUser),
      )
      const isOwnDoubt = Boolean(targetSnapshot?.isCurrentUser)
      const xpAwarded = !alreadyAnsweredByUser && !isOwnDoubt ? XP_REWARDS.SUBMIT_ANSWER : 0

      const created: CommunityAnswer = {
        id: makeId('ans'),
        authorName: state.profile.displayName,
        authorHandle: `@${state.profile.username}`,
        authorCollege: state.profile.college,
        authorAvatarId: state.selectedAvatarId,
        authorTone: 'primary',
        isCurrentUser: true,
        approachLabel: input.approachLabel.trim() || 'Alternative View',
        content: input.content.trim(),
        helpfulCount: 1,
        createdAt: new Date().toISOString(),
      }

      setState((prev) => {
        const targetDoubt = prev.doubts.find((d) => d.id === input.doubtId)
        const alreadyInPrev = Boolean(targetDoubt?.answers.some((a) => a.isCurrentUser))
        const prevXp = !alreadyInPrev && targetDoubt && !targetDoubt.isCurrentUser ? XP_REWARDS.SUBMIT_ANSWER : 0

        return {
          ...prev,
          xp: prev.xp + prevXp,
          lifetimeXp: prev.lifetimeXp + prevXp,
          weeklyXp: prev.weeklyXp + prevXp,
          subjectXp: targetDoubt && prevXp > 0
            ? {
                ...prev.subjectXp,
                [targetDoubt.subjectId]:
                  (prev.subjectXp[targetDoubt.subjectId] ?? 0) + prevXp,
              }
            : prev.subjectXp,
          doubts: prev.doubts.map((doubt) =>
            doubt.id === input.doubtId
              ? {
                  ...doubt,
                  answers: [created, ...doubt.answers],
                  trendingScore: doubt.trendingScore + (prevXp > 0 ? 5 : 1),
                }
              : doubt,
          ),
          questState:
            prevXp > 0
              ? {
                  ...prev.questState,
                  dailyCounters: {
                    ...prev.questState.dailyCounters,
                    answersSubmittedIds: addUnique(
                      prev.questState.dailyCounters.answersSubmittedIds,
                      input.doubtId,
                    ),
                  },
                  weeklyCounters: {
                    ...prev.questState.weeklyCounters,
                    answersSubmittedIds: addUnique(
                      prev.questState.weeklyCounters.answersSubmittedIds,
                      input.doubtId,
                    ),
                  },
                }
              : prev.questState,
          activityLog: pushActivity(prev.activityLog, {
            kind: 'answer',
            title: `Shared a solution in ${targetDoubt?.topicName ?? 'Community'}`,
            detail: targetDoubt?.title ?? 'Peer doubt',
            xpDelta: prevXp > 0 ? prevXp : undefined,
          }),
        }
      })

      return { answer: created, xpAwarded }
    },
    [
      isBackendSynced,
      refreshFromServer,
      state.doubts,
      state.profile.college,
      state.profile.displayName,
      state.profile.username,
      state.selectedAvatarId,
    ],
  )

  const submitCommunityAnswer = useCallback(
    async (input: SubmitAnswerInput): Promise<CommunityAnswer> =>
      (await submitCommunityAnswerChecked(input)).answer,
    [submitCommunityAnswerChecked],
  )

  const toggleHelpfulAnswer = useCallback(
    (doubtId: string, answerId: string) => {
      if (isBackendSynced && /^\d+$/.test(answerId)) {
        void api.doubts
          .toggleHelpful(answerId)
          .then(() => refreshFromServer())
          .catch((err) => console.error('[st.QUEST] toggleHelpful sync failed:', err))
      }
      setState((prev) => {
      const alreadyHelpful = prev.helpfulAnswerIds.includes(answerId)
      const nextHelpfulIds = alreadyHelpful
        ? prev.helpfulAnswerIds.filter((id) => id !== answerId)
        : [...prev.helpfulAnswerIds, answerId]

      return {
        ...prev,
        helpfulAnswerIds: nextHelpfulIds,
        questState: alreadyHelpful
          ? prev.questState
          : {
              ...prev.questState,
              weeklyCounters: {
                ...prev.questState.weeklyCounters,
                helpfulAnswerIds: addUnique(prev.questState.weeklyCounters.helpfulAnswerIds, answerId),
              },
            },
        doubts: prev.doubts.map((doubt) =>
          doubt.id !== doubtId
            ? doubt
            : {
                ...doubt,
                answers: doubt.answers.map((ans) =>
                  ans.id !== answerId
                    ? ans
                    : {
                        ...ans,
                        helpfulCount: Math.max(0, ans.helpfulCount + (alreadyHelpful ? -1 : 1)),
                      },
                ),
              },
        ),
      }
    })
  }, [isBackendSynced, refreshFromServer])

  const toggleSavedAnswer = useCallback(
    (answerId: string) => {
      if (isBackendSynced && /^\d+$/.test(answerId)) {
        void api.doubts
          .toggleSave(answerId)
          .catch((err) => console.error('[st.QUEST] toggleSave sync failed:', err))
      }
      setState((prev) => {
        const exists = prev.savedAnswerIds.includes(answerId)
        return {
          ...prev,
          savedAnswerIds: exists
            ? prev.savedAnswerIds.filter((id) => id !== answerId)
            : [answerId, ...prev.savedAnswerIds],
        }
      })
    },
    [isBackendSynced],
  )

  const purchaseAvatar = useCallback(
    (avatarId: string): { ok: boolean; reason?: string } => {
      const avatar = AVATAR_CATALOG.find((item) => item.id === avatarId)
      if (!avatar) return { ok: false, reason: 'Avatar not found.' }
      if (state.ownedAvatarIds.includes(avatarId)) {
        return { ok: false, reason: 'You already own this avatar.' }
      }
      if (state.xp < avatar.priceXp) {
        return {
          ok: false,
          reason: `Need ${avatar.priceXp - state.xp} more XP to unlock ${avatar.name}.`,
        }
      }

      if (isBackendSynced) {
        void api.avatars
          .purchase(avatarId)
          .then(() => refreshFromServer())
          .catch((err) => console.error('[st.QUEST] avatar purchase sync failed:', err))
      }
      setState((prev) => {
        if (prev.ownedAvatarIds.includes(avatarId) || prev.xp < avatar.priceXp) return prev
        return {
          ...prev,
          xp: prev.xp - avatar.priceXp,
          ownedAvatarIds: [...prev.ownedAvatarIds, avatarId],
          selectedAvatarId: avatarId,
          activityLog: pushActivity(prev.activityLog, {
            kind: 'avatar',
            title: `Unlocked ${avatar.name} avatar`,
            detail: `${avatar.rarity} crest equipped from XP Shop`,
            xpDelta: -avatar.priceXp,
          }),
        }
      })

      return { ok: true }
    },
    [isBackendSynced, refreshFromServer, state.ownedAvatarIds, state.xp],
  )

  const selectAvatar = useCallback(
    (avatarId: string) => {
      if (isBackendSynced) {
        void api.avatars
          .select(avatarId)
          .catch((err) => console.error('[st.QUEST] avatar select sync failed:', err))
      }
      setState((prev) => {
        if (!prev.ownedAvatarIds.includes(avatarId)) return prev
        return { ...prev, selectedAvatarId: avatarId }
      })
    },
    [isBackendSynced],
  )

  const updateProfile = useCallback(
    (updates: Partial<StudentProfile>) => {
      if (isBackendSynced) {
        void api.profile
          .update({
            displayName: updates.displayName,
            bio: updates.bio,
            college: updates.college,
            branch: updates.branch,
            academicYear: updates.academicYear,
            dailyGoalMinutes: updates.dailyGoalMinutes,
            learningStyle: updates.learningStyle,
            selectedSubjects: updates.selectedSubjects,
            notifyStreak: updates.notifications?.streakReminders,
            notifyReplies: updates.notifications?.communityReplies,
            notifyLeaderboard: updates.notifications?.leaderboardUpdates,
            notifyBreakPrompt: updates.notifications?.breakPrompt,
            privacyGlobalLeaderboard: updates.privacy?.showOnGlobalLeaderboard,
            privacyShowCollege: updates.privacy?.showCollegeOnProfile,
            privacyFriendsComparison: updates.privacy?.allowFriendsComparison,
          })
          .catch((err) => console.error('[st.QUEST] profile update sync failed:', err))
      }
      setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...updates,
        notifications: {
          ...prev.profile.notifications,
          ...(updates.notifications ?? {}),
        },
        privacy: {
          ...prev.profile.privacy,
          ...(updates.privacy ?? {}),
        },
      },
      activityLog: pushActivity(prev.activityLog, {
        kind: 'profile',
        title: 'Updated profile preferences',
        detail: 'Identity and workspace settings saved locally',
      }),
    }))
  }, [])

  const toggleSelectedSubject = useCallback(
    (subjectId: string) => {
      const exists = state.profile.selectedSubjects.includes(subjectId)
      if (exists && state.profile.selectedSubjects.length === 1) return
      const nextSubjects = exists
        ? state.profile.selectedSubjects.filter((id) => id !== subjectId)
        : [...state.profile.selectedSubjects, subjectId]

      if (isBackendSynced) {
        void api.profile
          .update({ selectedSubjects: nextSubjects })
          .catch((err) => console.error('[st.QUEST] selectedSubjects sync failed:', err))
      }

      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          selectedSubjects: nextSubjects,
        },
      }))
    },
    [isBackendSynced, state.profile.selectedSubjects],
  )

  const revealMysteryQuest = useCallback(() => {
    const mysteryId = getAllActiveQuests(state.questState.dailyDateKey).find(
      (q) => q.category === 'mystery',
    )?.id
    if (isBackendSynced && mysteryId) {
      void api.quests
        .reveal(mysteryId)
        .catch((err) => console.error('[st.QUEST] mystery reveal sync failed:', err))
    }
    setState((prev) => {
      if (prev.questState.mysteryRevealed) return prev
      return {
        ...prev,
        questState: {
          ...prev.questState,
          mysteryRevealed: true,
        },
        activityLog: pushActivity(prev.activityLog, {
          kind: 'quest',
          title: 'Revealed Daily Mystery Quest',
          detail: 'Uncovered today’s bonus challenge',
        }),
      }
    })
  }, [isBackendSynced, state.questState.dailyDateKey])

  const markConceptRevised = useCallback(
    (conceptId: string) => {
      if (state.questState.dailyCounters.revisedConceptIds.includes(conceptId)) return
      if (isBackendSynced) {
        void api.quests
          .recordRevision()
          .catch((err) => console.error('[st.QUEST] revision sync failed:', err))
      }
      setState((prev) => {
        if (prev.questState.dailyCounters.revisedConceptIds.includes(conceptId)) return prev
        return {
          ...prev,
          questState: {
            ...prev.questState,
            dailyCounters: {
              ...prev.questState.dailyCounters,
              revisedConceptIds: addUnique(prev.questState.dailyCounters.revisedConceptIds, conceptId),
            },
          },
        }
      })
    },
    [isBackendSynced, state.questState.dailyCounters.revisedConceptIds],
  )

  const claimQuestReward = useCallback(
    (questId: string): { ok: boolean; xpAwarded?: number; reason?: string } => {
      const quests = getAllActiveQuests(state.questState.dailyDateKey)
      const quest = quests.find((item) => item.id === questId)
      if (!quest) return { ok: false, reason: 'Quest not found.' }
      if (quest.category === 'mystery' && !state.questState.mysteryRevealed) {
        return { ok: false, reason: 'Reveal the mystery quest first.' }
      }
      if (isQuestClaimed(quest, state.questState)) {
        return { ok: false, reason: 'Reward already claimed for this period.' }
      }

      const progress = computeQuestProgress(quest, state.questState, state.streakDays)
      if (progress < quest.target) {
        return { ok: false, reason: `Complete ${quest.target - progress} more to claim.` }
      }

      const now = new Date().toISOString()
      if (isBackendSynced) {
        void api.quests
          .claim(quest.id)
          .then(() => refreshFromServer())
          .catch((err) => console.error('[st.QUEST] quest claim sync failed:', err))
      }

      setState((prev) => {
        if (isQuestClaimed(quest, prev.questState)) return prev
        const nextQuestState =
          quest.category === 'daily'
            ? {
                ...prev.questState,
                claimedDailyIds: addUnique(prev.questState.claimedDailyIds, quest.id),
              }
            : quest.category === 'weekly'
              ? {
                  ...prev.questState,
                  claimedWeeklyIds: addUnique(prev.questState.claimedWeeklyIds, quest.id),
                }
              : {
                  ...prev.questState,
                  mysteryClaimed: true,
                }

        return {
          ...prev,
          xp: prev.xp + quest.xpReward,
          lifetimeXp: prev.lifetimeXp + quest.xpReward,
          weeklyXp: prev.weeklyXp + quest.xpReward,
          questState: nextQuestState,
          completedQuests: [
            {
              id: makeId('quest'),
              title: quest.title,
              subjectName:
                quest.category === 'daily'
                  ? 'Daily Quest'
                  : quest.category === 'weekly'
                    ? 'Weekly Challenge'
                    : 'Daily Mystery',
              xpEarned: quest.xpReward,
              completedAt: now,
            },
            ...prev.completedQuests,
          ].slice(0, 20),
          activityLog: pushActivity(prev.activityLog, {
            kind: 'quest',
            title: `Claimed ${quest.category === 'mystery' ? 'Mystery Quest' : quest.category === 'weekly' ? 'Weekly Challenge' : 'Daily Quest'}`,
            detail: quest.title,
            xpDelta: quest.xpReward,
          }),
        }
      })

      return { ok: true, xpAwarded: quest.xpReward }
    },
    [isBackendSynced, refreshFromServer, state.questState, state.streakDays],
  )

  const createSquad = useCallback(
    (input: {
      name: string
      description: string
      subjectIds: string[]
      avatarId: string
      weeklyGoalXp: number
    }): StudySquad => {
      const now = new Date().toISOString()
      const created: StudySquad = {
        id: makeId('squad'),
        name: input.name.trim(),
        description: input.description.trim(),
        avatarId: input.avatarId || state.selectedAvatarId,
        tone: 'primary',
        subjectIds: input.subjectIds.length > 0 ? input.subjectIds : ['dsa'],
        weeklyGoalXp: Math.max(200, Math.round(input.weeklyGoalXp)),
        isJoined: true,
        members: [],
        messages: [
          {
            id: makeId('smsg'),
            authorName: state.profile.displayName,
            authorAvatarId: state.selectedAvatarId,
            authorTone: 'primary',
            isCurrentUser: true,
            text: `Created ${input.name.trim()} with a weekly team target of ${Math.round(input.weeklyGoalXp)} XP.`,
            kind: 'milestone',
            createdAt: now,
          },
        ],
        createdAt: now,
      }

      if (isBackendSynced) {
        void api.squads
          .create({
            name: input.name.trim(),
            description: input.description.trim(),
            avatarId: input.avatarId || state.selectedAvatarId,
            subjectIds: input.subjectIds.length > 0 ? input.subjectIds : ['dsa'],
            weeklyGoalXp: Math.max(200, Math.round(input.weeklyGoalXp)),
          })
          .then(() => refreshFromServer())
          .catch((err) => console.error('[st.QUEST] createSquad sync failed:', err))
      }

      setState((prev) => ({
        ...prev,
        squads: [created, ...prev.squads],
        activityLog: pushActivity(prev.activityLog, {
          kind: 'squad',
          title: `Created squad "${created.name}"`,
          detail: `Weekly goal: ${created.weeklyGoalXp} XP`,
        }),
      }))

      return created
    },
    [isBackendSynced, refreshFromServer, state.profile.displayName, state.selectedAvatarId],
  )

  const joinSquad = useCallback(
    (squadId: string) => {
      if (isBackendSynced && /^\d+$/.test(squadId)) {
        void api.squads
          .join(squadId)
          .then(() => refreshFromServer())
          .catch((err) => console.error('[st.QUEST] joinSquad sync failed:', err))
      }
      setState((prev) => {
      const target = prev.squads.find((s) => s.id === squadId)
      if (!target || target.isJoined) return prev
      return {
        ...prev,
        squads: prev.squads.map((s) =>
          s.id === squadId
            ? {
                ...s,
                isJoined: true,
                messages: [
                  ...s.messages,
                  {
                    id: makeId('smsg'),
                    authorName: prev.profile.displayName,
                    authorAvatarId: prev.selectedAvatarId,
                    authorTone: 'primary' as const,
                    isCurrentUser: true,
                    text: `${prev.profile.displayName} joined the squad.`,
                    kind: 'milestone' as const,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : s,
        ),
        squadInvitations: prev.squadInvitations.map((inv) =>
          inv.squadId === squadId && inv.status === 'pending'
            ? { ...inv, status: 'accepted' as const }
            : inv,
        ),
        activityLog: pushActivity(prev.activityLog, {
          kind: 'squad',
          title: `Joined squad "${target.name}"`,
          detail: 'Collaborating on weekly learning targets',
        }),
      }
    })
  }, [isBackendSynced, refreshFromServer])

  const leaveSquad = useCallback(
    (squadId: string) => {
      if (isBackendSynced && /^\d+$/.test(squadId)) {
        void api.squads
          .leave(squadId)
          .then(() => refreshFromServer())
          .catch((err) => console.error('[st.QUEST] leaveSquad sync failed:', err))
      }
      setState((prev) => {
      const target = prev.squads.find((s) => s.id === squadId)
      if (!target || !target.isJoined) return prev
      return {
        ...prev,
        squads: prev.squads.map((s) =>
          s.id === squadId
            ? {
                ...s,
                isJoined: false,
                messages: [
                  ...s.messages,
                  {
                    id: makeId('smsg'),
                    authorName: prev.profile.displayName,
                    authorAvatarId: prev.selectedAvatarId,
                    authorTone: 'primary' as const,
                    isCurrentUser: true,
                    text: `${prev.profile.displayName} left the squad.`,
                    kind: 'milestone' as const,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : s,
        ),
        activityLog: pushActivity(prev.activityLog, {
          kind: 'squad',
          title: `Left squad "${target.name}"`,
          detail: 'Updated squad memberships',
        }),
      }
    })
  }, [isBackendSynced, refreshFromServer])

  const postSquadMessage = useCallback(
    (squadId: string, text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      if (isBackendSynced && /^\d+$/.test(squadId)) {
        void api.squads
          .postMessage(squadId, trimmed)
          .catch((err) => console.error('[st.QUEST] squad message sync failed:', err))
      }
      setState((prev) => ({
      ...prev,
      squads: prev.squads.map((s) =>
        s.id === squadId
          ? {
              ...s,
              messages: [
                ...s.messages,
                {
                  id: makeId('smsg'),
                  authorName: prev.profile.displayName,
                  authorAvatarId: prev.selectedAvatarId,
                  authorTone: 'primary' as const,
                  isCurrentUser: true,
                  text: trimmed,
                  kind: 'chat' as const,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : s,
      ),
    }))
  }, [])

  const updateSquadWeeklyGoal = useCallback(
    (squadId: string, weeklyGoalXp: number) => {
      const safeGoal = Math.max(200, Math.round(weeklyGoalXp))
      if (isBackendSynced && /^\d+$/.test(squadId)) {
        void api.squads
          .updateGoal(squadId, safeGoal)
          .catch((err) => console.error('[st.QUEST] squad goal sync failed:', err))
      }
      setState((prev) => ({
        ...prev,
        squads: prev.squads.map((s) => (s.id === squadId ? { ...s, weeklyGoalXp: safeGoal } : s)),
      }))
    },
    [isBackendSynced],
  )

  const respondSquadInvitation = useCallback(
    (invitationId: string, accept: boolean) => {
      const invite = state.squadInvitations.find((inv) => inv.id === invitationId)
      if (!invite || invite.status !== 'pending') return
      if (isBackendSynced && /^\d+$/.test(invitationId)) {
        void api.squads
          .respondInvitation(invitationId, accept)
          .then(() => refreshFromServer())
          .catch((err) => console.error('[st.QUEST] invite response sync failed:', err))
      }
      if (accept) {
        joinSquad(invite.squadId)
      } else {
        setState((prev) => ({
          ...prev,
          squadInvitations: prev.squadInvitations.map((inv) =>
            inv.id === invitationId ? { ...inv, status: 'declined' as const } : inv,
          ),
        }))
      }
    },
    [isBackendSynced, joinSquad, refreshFromServer, state.squadInvitations],
  )

  const redeemReward = useCallback(
    (rewardId: string): { ok: boolean; reason?: string } => {
      const reward = REWARD_CATALOG.find((item) => item.id === rewardId)
      if (!reward) return { ok: false, reason: 'Reward not found.' }
      if (state.rewardRedemptions.some((r) => r.rewardId === rewardId)) {
        return { ok: false, reason: 'Reward already redeemed.' }
      }
      const userLevel = xpToLevel(state.lifetimeXp).level
      if (reward.minLevel && userLevel < reward.minLevel) {
        return { ok: false, reason: `Requires Level ${reward.minLevel} (currently Level ${userLevel}).` }
      }
      if (reward.minStreak && state.streakDays < reward.minStreak) {
        return { ok: false, reason: `Requires a ${reward.minStreak}-day streak.` }
      }
      if (state.xp < reward.costXp) {
        return { ok: false, reason: `Need ${reward.costXp - state.xp} more spendable XP.` }
      }

      const now = new Date().toISOString()
      if (isBackendSynced) {
        void api.rewards
          .redeem(rewardId)
          .then(() => refreshFromServer())
          .catch((err) => console.error('[st.QUEST] reward redeem sync failed:', err))
      }
      setState((prev) => {
        if (
          prev.rewardRedemptions.some((r) => r.rewardId === rewardId) ||
          prev.xp < reward.costXp
        ) {
          return prev
        }
        return {
          ...prev,
          xp: prev.xp - reward.costXp,
          rewardRedemptions: [
            {
              id: makeId('red'),
              rewardId: reward.id,
              title: reward.title,
              category: reward.category,
              costXp: reward.costXp,
              status: 'Redeemed (Demo)',
              redeemedAt: now,
            },
            ...prev.rewardRedemptions,
          ],
          activityLog: pushActivity(prev.activityLog, {
            kind: 'reward',
            title: `Redeemed ${reward.title}`,
            detail: 'Demo reward recorded in inventory',
            xpDelta: -reward.costXp,
          }),
        }
      })

      return { ok: true }
    },
    [state.lifetimeXp, state.rewardRedemptions, state.streakDays, state.xp],
  )

  const resetDemoProgress = useCallback(() => {
    const fresh = createInitialState()
    setState(fresh)
    setUnlockPopupOpen(false)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
    } catch {
      // Ignore
    }
  }, [])

  const remainingEntertainmentSeconds = Math.max(
    0,
    ENTERTAINMENT_UNLOCK_SECONDS - state.activeUsageSeconds,
  )

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      unlockPopupOpen,
      dismissUnlockPopup,
      completeLevel,
      submitDoubt,
      submitDoubtChecked,
      addFollowUp,
      submitCommunityAnswer,
      submitCommunityAnswerChecked,
      toggleHelpfulAnswer,
      toggleSavedAnswer,
      purchaseAvatar,
      selectAvatar,
      updateProfile,
      toggleSelectedSubject,
      claimQuestReward,
      revealMysteryQuest,
      markConceptRevised,
      createSquad,
      joinSquad,
      leaveSquad,
      postSquadMessage,
      updateSquadWeeklyGoal,
      respondSquadInvitation,
      redeemReward,
      resetDemoProgress,
      refreshFromServer,
      isBackendSynced,
      isHydrating,
      remainingEntertainmentSeconds,
    }),
    [
      state,
      unlockPopupOpen,
      dismissUnlockPopup,
      completeLevel,
      submitDoubt,
      submitDoubtChecked,
      addFollowUp,
      submitCommunityAnswer,
      submitCommunityAnswerChecked,
      toggleHelpfulAnswer,
      toggleSavedAnswer,
      purchaseAvatar,
      selectAvatar,
      updateProfile,
      toggleSelectedSubject,
      claimQuestReward,
      revealMysteryQuest,
      markConceptRevised,
      createSquad,
      joinSquad,
      leaveSquad,
      postSquadMessage,
      updateSquadWeeklyGoal,
      respondSquadInvitation,
      redeemReward,
      resetDemoProgress,
      refreshFromServer,
      isBackendSynced,
      isHydrating,
      remainingEntertainmentSeconds,
    ],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext)
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider')
  return ctx
}
