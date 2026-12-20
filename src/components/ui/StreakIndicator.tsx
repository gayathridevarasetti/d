import { Flame } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface StreakIndicatorProps {
  days: number
  active?: boolean
  compact?: boolean
  label?: string
  className?: string
}

export function StreakIndicator({
  days,
  active = true,
  compact = false,
  label = 'day streak',
  className,
}: StreakIndicatorProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border select-none transition-colors',
        active
          ? 'border-accent-amber/30 bg-accent-amber-soft text-accent-amber'
          : 'border-border-default bg-surface-overlay text-text-tertiary',
        compact ? 'h-7 px-2.5 gap-1.5 text-xs' : 'h-8 px-3 gap-1.5 text-xs',
        className,
      )}
    >
      <Flame
        className={cn('h-3.5 w-3.5 shrink-0', active ? 'text-accent-amber' : 'text-text-tertiary')}
        aria-hidden="true"
      />
      <span className="font-mono font-tabular font-semibold">{days}</span>
      {!compact && <span className="text-[11px] font-medium opacity-85">{label}</span>}
    </div>
  )
}
