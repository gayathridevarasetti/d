/**
 * Centralized typed frontend API client for st. QUEST.
 * - Uses VITE_API_URL (defaulting to /api/v1 via Vite dev proxy)
 * - Always sends HTTP-only session cookies via `credentials: 'include'`
 * - Never reads or writes JWTs or passwords in localStorage
 */

export const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '/api/v1'

export interface ApiEnvelope<T> {
  success: boolean
  data: T | null
  error: {
    code: string
    message: string
    details?: unknown
  } | null
  meta?: Record<string, unknown>
}

export class ApiClientError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
    Object.setPrototypeOf(this, ApiClientError.prototype)
  }
}

type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  skipUnauthorizedHook = false,
): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include', // HTTP-only session cookie
    })
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Could not reach the st. QUEST backend server. Check that it is running on port 4000.',
    )
  }

  let payload: ApiEnvelope<T> | null = null
  try {
    payload = (await res.json()) as ApiEnvelope<T>
  } catch {
    payload = null
  }

  if (!res.ok || !payload?.success) {
    const code = payload?.error?.code ?? `HTTP_${res.status}`
    const message = payload?.error?.message ?? `Request failed (${res.status}).`

    if (res.status === 401 && !skipUnauthorizedHook && onUnauthorized) {
      onUnauthorized()
    }

    throw new ApiClientError(res.status, code, message, payload?.error?.details)
  }

  return payload.data as T
}

export const api = {
  health: () =>
    request<{
      service: string
      status: 'ok' | 'degraded'
      database: { ok: boolean; error?: string }
      timestamp: string
    }>('/health', {}, true),

  auth: {
    register: (body: {
      email: string
      username: string
      password: string
      displayName: string
      college?: string
      branch?: string
      academicYear?: string
    }) =>
      request<{
        user: {
          id: number
          email: string
          username: string
          role: 'student' | 'admin'
          displayName: string
        }
      }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }, true),

    login: (body: { email: string; password: string }) =>
      request<{
        user: {
          id: number
          email: string
          username: string
          role: 'student' | 'admin'
          displayName: string
          selectedAvatarId?: string
        }
      }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }, true),

    logout: () => request<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' }, true),

    me: () =>
      request<{
        user: Record<string, unknown>
      }>('/auth/me', {}, true),
  },

  bootstrap: () => request<Record<string, unknown>>('/bootstrap'),

  profile: {
    get: () => request<{ profile: Record<string, unknown>; selectedSubjects: string[] }>('/profile'),
    update: (body: Record<string, unknown>) =>
      request<{ updated: boolean }>('/profile', { method: 'PATCH', body: JSON.stringify(body) }),
  },

  arena: {
    subjects: () => request<{ subjects: Record<string, unknown>[] }>('/arena/subjects'),
    topics: (subjectId: string) =>
      request<{ topics: Record<string, unknown>[] }>(`/arena/subjects/${subjectId}/topics`),
    levels: (subjectId: string, topicId: string) =>
      request<{ levels: Record<string, unknown>[] }>(
        `/arena/subjects/${subjectId}/topics/${topicId}/levels`,
      ),
    levelDetail: (levelId: number) =>
      request<{ level: Record<string, unknown>; questions: Record<string, unknown>[] }>(
        `/arena/levels/${levelId}`,
      ),
    submitAttempt: (levelId: number, answers: number[]) =>
      request<{
        score: number
        totalQuestions: number
        stars: number
        xpAwarded: number
        feedback: { questionId: number; correctIndex: number; isCorrect: boolean; explanation: string }[]
      }>(`/arena/levels/${levelId}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }),
  },

  xp: {
    balance: () =>
      request<{ spendable_xp: number; lifetime_xp: number; weekly_xp: number; level: number }>(
        '/xp/balance',
      ),
    transactions: (limit = 25) =>
      request<{ transactions: Record<string, unknown>[] }>(`/xp/transactions?limit=${limit}`),
    leaderboard: (mode: string, subjectId?: string) =>
      request<{ mode: string; leaderboard: Record<string, unknown>[] }>(
        `/xp/leaderboard?mode=${encodeURIComponent(mode)}${subjectId ? `&subjectId=${encodeURIComponent(subjectId)}` : ''}`,
      ),
  },

  quests: {
    list: () => request<{ quests: Record<string, unknown>[] }>('/quests'),
    reveal: (questId: string) =>
      request<{ questId: string; isRevealed: boolean }>(`/quests/${questId}/reveal`, {
        method: 'POST',
      }),
    claim: (questId: string) =>
      request<{
        xpAwarded: number
        balance: { spendableXp: number; lifetimeXp: number; weeklyXp: number }
      }>(`/quests/${questId}/claim`, { method: 'POST' }),
    recordRevision: () =>
      request<{ recorded: boolean }>('/quests/revision/record', { method: 'POST' }),
  },

  doubts: {
    list: (params?: { filter?: string; subjectId?: string; topicId?: string; excludeMine?: boolean }) => {
      const qs = new URLSearchParams()
      if (params?.filter) qs.set('filter', params.filter)
      if (params?.subjectId) qs.set('subjectId', params.subjectId)
      if (params?.topicId) qs.set('topicId', params.topicId)
      if (params?.excludeMine) qs.set('excludeMine', 'true')
      const suffix = qs.toString() ? `?${qs.toString()}` : ''
      return request<{ doubts: Record<string, unknown>[] }>(`/doubts${suffix}`)
    },
    create: (body: {
      subjectId: string
      topicId: string
      title: string
      description: string
      codeSnippet?: string
    }) =>
      request<{
        id: number
        xpAwarded: number
        instantExplanation: { summary: string; takeaways: string[]; tip: string }
      }>('/doubts', { method: 'POST', body: JSON.stringify(body) }),
    answer: (doubtId: number | string, body: { approachLabel: string; content: string }) =>
      request<{ id: number; xpAwarded: number }>(`/doubts/${doubtId}/answers`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    followUp: (doubtId: number | string, messageText: string) =>
      request<{
        studentMessage: { id: number; role: 'student'; messageText: string }
        replyMessage: { id: number; role: 'instant'; messageText: string }
      }>(`/doubts/${doubtId}/follow-ups`, {
        method: 'POST',
        body: JSON.stringify({ messageText }),
      }),
    toggleHelpful: (answerId: number | string) =>
      request<{ helpful: boolean }>(`/doubts/answers/${answerId}/helpful`, { method: 'POST' }),
    toggleSave: (answerId: number | string) =>
      request<{ saved: boolean }>(`/doubts/answers/${answerId}/save`, { method: 'POST' }),
  },

  squads: {
    list: () => request<{ squads: Record<string, unknown>[] }>('/squads'),
    create: (body: {
      name: string
      description: string
      avatarId: string
      subjectIds: string[]
      weeklyGoalXp: number
    }) => request<{ id: number }>('/squads', { method: 'POST', body: JSON.stringify(body) }),
    join: (squadId: number | string) =>
      request<{ joined: boolean }>(`/squads/${squadId}/join`, { method: 'POST' }),
    leave: (squadId: number | string) =>
      request<{ left: boolean }>(`/squads/${squadId}/leave`, { method: 'POST' }),
    updateGoal: (squadId: number | string, weeklyGoalXp: number) =>
      request<{ weeklyGoalXp: number }>(`/squads/${squadId}/goal`, {
        method: 'PATCH',
        body: JSON.stringify({ weeklyGoalXp }),
      }),
    postMessage: (squadId: number | string, messageText: string) =>
      request<{ id: number }>(`/squads/${squadId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ messageText }),
      }),
    respondInvitation: (invitationId: number | string, accept: boolean) =>
      request<{ status: string }>(`/squads/invitations/${invitationId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ accept }),
      }),
  },

  rewards: {
    list: () => request<{ rewards: Record<string, unknown>[] }>('/rewards'),
    redemptions: () => request<{ redemptions: Record<string, unknown>[] }>('/rewards/redemptions'),
    redeem: (rewardId: string) =>
      request<{
        rewardId: string
        xpDeducted: number
        balance: { spendableXp: number; lifetimeXp: number; weeklyXp: number }
      }>(`/rewards/${rewardId}/redeem`, { method: 'POST' }),
  },

  avatars: {
    list: () => request<{ avatars: Record<string, unknown>[] }>('/avatars'),
    purchase: (avatarId: string) =>
      request<{
        avatarId: string
        balance: { spendableXp: number; lifetimeXp: number; weeklyXp: number }
      }>(`/avatars/${avatarId}/purchase`, { method: 'POST' }),
    select: (avatarId: string) =>
      request<{ selectedAvatarId: string }>(`/avatars/${avatarId}/select`, { method: 'POST' }),
  },

  progress: {
    passport: () =>
      request<{ skills: Record<string, unknown>[]; achievements: Record<string, unknown>[] }>(
        '/progress/passport',
      ),
    activity: (limit = 25) =>
      request<{ activity: Record<string, unknown>[] }>(`/progress/activity?limit=${limit}`),
  },
}
