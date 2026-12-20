import { cn } from '@/lib/utils'
import type { AccentTone } from '@/types/navigation'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type AvatarStatus = 'online' | 'focus' | 'offline'

export interface AvatarProps {
  name: string
  src?: string
  size?: AvatarSize
  tone?: AccentTone
  status?: AvatarStatus
  className?: string
}

const SIZE_CLASSES: Record<AvatarSize, { root: string; text: string; dot: string }> = {
  xs: { root: 'h-6 w-6 text-[10px]', text: 'font-semibold', dot: 'h-2 w-2 border' },
  sm: { root: 'h-8 w-8 text-xs', text: 'font-semibold', dot: 'h-2.5 w-2.5 border-[1.5px]' },
  md: { root: 'h-10 w-10 text-sm', text: 'font-semibold', dot: 'h-2.5 w-2.5 border-2' },
  lg: { root: 'h-12 w-12 text-base', text: 'font-semibold', dot: 'h-3 w-3 border-2' },
  xl: { root: 'h-16 w-16 text-lg', text: 'font-bold', dot: 'h-3.5 w-3.5 border-2' },
}

const TONE_CLASSES: Record<AccentTone, string> = {
  primary: 'bg-accent-primary-soft text-[#c4bcff] border-accent-primary/35',
  secondary: 'bg-accent-secondary-soft text-accent-secondary border-accent-secondary/35',
  mint: 'bg-accent-mint-soft text-accent-mint border-accent-mint/35',
  amber: 'bg-accent-amber-soft text-accent-amber border-accent-amber/35',
  coral: 'bg-accent-coral-soft text-accent-coral border-accent-coral/35',
  neutral: 'bg-surface-overlay text-text-secondary border-border-default',
}

const STATUS_COLORS: Record<AvatarStatus, string> = {
  online: 'bg-accent-mint',
  focus: 'bg-accent-amber',
  offline: 'bg-text-tertiary',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'SQ'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function Avatar({
  name,
  src,
  size = 'md',
  tone = 'primary',
  status,
  className,
}: AvatarProps) {
  const sizing = SIZE_CLASSES[size]

  return (
    <span className={cn('relative inline-flex shrink-0 select-none', className)}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={cn(
            'rounded-full object-cover border border-border-default bg-surface-elevated',
            sizing.root,
          )}
        />
      ) : (
        <span
          aria-label={name}
          className={cn(
            'inline-flex items-center justify-center rounded-full border font-display',
            sizing.root,
            sizing.text,
            TONE_CLASSES[tone],
          )}
        >
          {getInitials(name)}
        </span>
      )}
      {status && (
        <span
          aria-label={`Status: ${status}`}
          className={cn(
            'absolute bottom-0 right-0 rounded-full border-surface',
            sizing.dot,
            STATUS_COLORS[status],
          )}
        />
      )}
    </span>
  )
}

export interface AvatarGroupProps {
  children: React.ReactNode
  overflowCount?: number
  className?: string
}

export function AvatarGroup({ children, overflowCount, className }: AvatarGroupProps) {
  return (
    <div className={cn('flex items-center -space-x-2', className)}>
      {children}
      {overflowCount !== undefined && overflowCount > 0 && (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-default bg-surface-elevated font-mono text-[11px] font-medium text-text-secondary ring-2 ring-surface">
          +{overflowCount}
        </span>
      )}
    </div>
  )
}
