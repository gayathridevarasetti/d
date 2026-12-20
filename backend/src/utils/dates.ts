import crypto from 'node:crypto'

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getLocalWeekKey(date: Date = new Date()): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const dayOfWeek = copy.getDay()
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  copy.setDate(copy.getDate() + diffToMonday)
  return getLocalDateKey(copy)
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex')
}

export function xpToLevel(lifetimeXp: number): number {
  return Math.max(1, Math.floor(lifetimeXp / 400) + 1)
}
