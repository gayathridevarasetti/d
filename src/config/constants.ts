/**
 * Central frontend prototype configuration constants.
 * Adjust ENTERTAINMENT_UNLOCK_SECONDS temporarily if you need to test the unlock popup quickly.
 */
export const ENTERTAINMENT_UNLOCK_SECONDS = 300 // 5 minutes of active foreground usage

export const XP_REWARDS = {
  LEVEL_BASE: 40,
  STAR_BONUS: 20,
  POST_DOUBT: 15,
  SUBMIT_ANSWER: 25,
} as const

export const STORAGE_KEY = 'st-quest-prototype-state-v1'

export function xpToLevel(totalXp: number): {
  level: number
  currentLevelXp: number
  nextLevelXp: number
  progressPercent: number
} {
  const step = 400
  const level = Math.max(1, Math.floor(totalXp / step) + 1)
  const currentLevelXp = totalXp % step
  return {
    level,
    currentLevelXp,
    nextLevelXp: step,
    progressPercent: Math.round((currentLevelXp / step) * 100),
  }
}

export function makeLevelKey(subjectId: string, topicId: string, levelId: string): string {
  return `${subjectId}::${topicId}::${levelId}`
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds))
  const minutes = Math.floor(clamped / 60)
  const seconds = clamped % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const mins = Math.max(0, Math.floor(diffMs / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}
