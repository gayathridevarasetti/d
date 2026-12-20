import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merges Tailwind class names cleanly without conflicting utilities. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/** Formats numeric values with compact separators (e.g. 1,450). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

/** Clamps a percentage value into [0, 100]. */
export function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}
