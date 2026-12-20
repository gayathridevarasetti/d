export interface AuthTokenPayload {
  sub: number
  username: string
  role: 'student' | 'admin'
}

export interface SafeUser {
  id: number
  email: string
  username: string
  role: 'student' | 'admin'
  displayName: string
  bio: string
  college: string
  branch: string
  academicYear: string
  selectedAvatarId: string
  streakDays: number
}

export interface XpBalanceRow {
  user_id: number
  spendable_xp: number
  lifetime_xp: number
  weekly_xp: number
  weekly_period_key: string
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload
    }
  }
}
