import { cn } from '@/lib/utils'
import { renderAvatarEmblem } from '@/data/avatars'
import { Avatar, type AvatarSize, type AvatarStatus } from '@/components/ui/Avatar'
import type { AccentTone } from '@/types/navigation'

export interface QuestAvatarProps {
  name: string
  avatarId?: string
  size?: AvatarSize
  tone?: AccentTone
  status?: AvatarStatus
  className?: string
  ringClassName?: string
}

const SIZE_MAP: Record<AvatarSize, { root: string; dot: string }> = {
  xs: { root: 'h-6 w-6', dot: 'h-2 w-2 border' },
  sm: { root: 'h-8 w-8', dot: 'h-2.5 w-2.5 border-[1.5px]' },
  md: { root: 'h-10 w-10', dot: 'h-2.5 w-2.5 border-2' },
  lg: { root: 'h-12 w-12', dot: 'h-3 w-3 border-2' },
  xl: { root: 'h-16 w-16', dot: 'h-3.5 w-3.5 border-2' },
}

const STATUS_COLORS: Record<AvatarStatus, string> = {
  online: 'bg-accent-mint',
  focus: 'bg-accent-amber',
  offline: 'bg-text-tertiary',
}

/**
 * Renders an equipped st. QUEST geometric SVG avatar crest,
 * falling back cleanly to initials Avatar if no emblem id is set.
 */
export function QuestAvatar({
  name,
  avatarId,
  size = 'md',
  tone = 'primary',
  status,
  className,
  ringClassName,
}: QuestAvatarProps) {
  if (!avatarId) {
    return <Avatar name={name} size={size} tone={tone} status={status} className={className} />
  }

  const sizing = SIZE_MAP[size]

  return (
    <span className={cn('relative inline-flex shrink-0 select-none', className)}>
      <span
        aria-label={name}
        className={cn(
          'inline-flex overflow-hidden rounded-full border border-border-default bg-surface-elevated shadow-[0_2px_10px_-4px_rgba(0,0,0,0.8)]',
          sizing.root,
          ringClassName,
        )}
      >
        {renderAvatarEmblem(avatarId)}
      </span>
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
