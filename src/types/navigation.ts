import type { LucideIcon } from 'lucide-react'

export type NavGroupId = 'core' | 'social' | 'progress' | 'break'

export type AccentTone = 'primary' | 'secondary' | 'mint' | 'amber' | 'coral' | 'neutral'

export interface NavItem {
  id: string
  label: string
  shortLabel?: string
  path: string
  description: string
  icon: LucideIcon
  group: NavGroupId
  accent: AccentTone
  plannedStep: string
  plannedCapabilities: string[]
  statusLabel?: string
}

export interface NavGroupMeta {
  id: NavGroupId
  label: string
}
