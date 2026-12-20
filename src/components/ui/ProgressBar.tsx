import { motion } from 'framer-motion'
import { clampPercent, cn } from '@/lib/utils'
import type { AccentTone } from '@/types/navigation'

export interface ProgressBarProps {
  value: number
  max?: number
  label?: string
  valueLabel?: string
  tone?: AccentTone
  size?: 'sm' | 'md' | 'lg'
  showPercent?: boolean
  className?: string
}

const FILL_CLASSES: Record<AccentTone, string> = {
  primary: 'bg-accent-primary',
  secondary: 'bg-accent-secondary',
  mint: 'bg-accent-mint',
  amber: 'bg-accent-amber',
  coral: 'bg-accent-coral',
  neutral: 'bg-text-secondary',
}

const HEIGHT_CLASSES = {
  sm: 'h-1.5',
  md: 'h-2',
  lg: 'h-2.5',
} as const

export function ProgressBar({
  value,
  max = 100,
  label,
  valueLabel,
  tone = 'primary',
  size = 'md',
  showPercent = false,
  className,
}: ProgressBarProps) {
  const safeMax = max <= 0 ? 100 : max
  const percent = clampPercent((value / safeMax) * 100)

  return (
    <div className={cn('w-full space-y-1.5', className)}>
      {(label || valueLabel || showPercent) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-text-secondary font-medium truncate">{label}</span>
          <span className="font-mono font-tabular text-text-tertiary shrink-0">
            {valueLabel ?? (showPercent ? `${Math.round(percent)}%` : null)}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? 'Progress'}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        className={cn(
          'w-full rounded-full bg-surface-overlay overflow-hidden border border-border-subtle/60',
          HEIGHT_CLASSES[size],
        )}
      >
        <motion.div
          className={cn('h-full rounded-full', FILL_CLASSES[tone])}
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )
}
