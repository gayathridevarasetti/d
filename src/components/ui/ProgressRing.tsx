import { motion } from 'framer-motion'
import { clampPercent, cn } from '@/lib/utils'
import type { AccentTone } from '@/types/navigation'

export interface ProgressRingProps {
  value: number
  size?: number
  strokeWidth?: number
  tone?: AccentTone
  label?: string
  sublabel?: string
  className?: string
}

const STROKE_COLORS: Record<AccentTone, string> = {
  primary: '#7C6CF6',
  secondary: '#22D3EE',
  mint: '#34D399',
  amber: '#F5B74C',
  coral: '#F87171',
  neutral: '#9AA7BE',
}

export function ProgressRing({
  value,
  size = 84,
  strokeWidth = 7,
  tone = 'primary',
  label,
  sublabel,
  className,
}: ProgressRingProps) {
  const percent = clampPercent(value)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (percent / 100) * circumference

  return (
    <div
      className={cn('relative inline-flex items-center justify-center shrink-0', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={sublabel ? `${sublabel} progress` : 'Progress ring'}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={STROKE_COLORS[tone]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono font-tabular text-sm font-semibold text-text-primary leading-none">
          {label ?? `${Math.round(percent)}%`}
        </span>
        {sublabel && (
          <span className="mt-1 text-[10px] text-text-tertiary uppercase tracking-wider leading-none">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  )
}
