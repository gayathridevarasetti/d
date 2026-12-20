import { Zap } from 'lucide-react'
import { cn, formatNumber } from '@/lib/utils'

export interface XpIndicatorProps {
  xp: number
  level?: number
  delta?: number
  compact?: boolean
  className?: string
}

export function XpIndicator({
  xp,
  level,
  delta,
  compact = false,
  className,
}: XpIndicatorProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border border-accent-primary/28 bg-accent-primary-soft text-text-primary select-none',
        compact ? 'h-7 px-2.5 gap-1.5 text-xs' : 'h-8 px-3 gap-2 text-xs',
        className,
      )}
    >
      <Zap className="h-3.5 w-3.5 text-accent-primary shrink-0" aria-hidden="true" />
      <span className="font-mono font-tabular font-semibold tracking-tight">
        {formatNumber(xp)}
        <span className="ml-1 text-[10px] font-medium text-[#b4abff]">XP</span>
      </span>
      {level !== undefined && (
        <span className="border-l border-accent-primary/25 pl-2 font-mono font-tabular text-[11px] text-text-secondary">
          Lv {level}
        </span>
      )}
      {delta !== undefined && delta > 0 && (
        <span className="rounded-full bg-accent-mint-soft px-1.5 py-0.5 font-mono font-tabular text-[10px] font-medium text-accent-mint">
          +{delta}
        </span>
      )}
    </div>
  )
}
