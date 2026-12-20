import { cn } from '@/lib/utils'

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
  collapsed?: boolean
  className?: string
}

const SIZE_MAP = {
  sm: {
    mark: 'h-7 w-7',
    wordmark: 'text-sm',
    tagline: 'text-[10px]',
  },
  md: {
    mark: 'h-8 w-8',
    wordmark: 'text-[15px]',
    tagline: 'text-[11px]',
  },
  lg: {
    mark: 'h-11 w-11',
    wordmark: 'text-xl',
    tagline: 'text-xs',
  },
} as const

export function BrandLogo({
  size = 'md',
  showTagline = false,
  collapsed = false,
  className,
}: BrandLogoProps) {
  const styles = SIZE_MAP[size]

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center rounded-[10px] bg-surface-elevated border border-accent-primary/35 shadow-[0_0_20px_-8px_rgba(124,108,246,0.55)]',
          styles.mark,
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-[72%] w-[72%]" fill="none">
          <path
            d="M16 3.5L27 9.85V22.15L16 28.5L5 22.15V9.85L16 3.5Z"
            fill="rgba(124,108,246,0.18)"
            stroke="#7C6CF6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M16 8.5L21.8 16L16 23.5L10.2 16L16 8.5Z"
            fill="#22D3EE"
            fillOpacity="0.92"
          />
          <circle cx="16" cy="16" r="2.2" fill="#090D18" />
        </svg>
      </span>

      {!collapsed && (
        <span className="flex flex-col leading-none min-w-0">
          <span
            className={cn(
              'font-display font-bold tracking-tight text-text-primary flex items-baseline gap-1',
              styles.wordmark,
            )}
          >
            <span className="text-text-secondary font-medium">st.</span>
            <span className="tracking-[0.04em]">QUEST</span>
          </span>
          {showTagline && (
            <span className={cn('mt-1 text-text-tertiary truncate', styles.tagline)}>
              Learn together. Solve differently.
            </span>
          )}
        </span>
      )}
    </div>
  )
}
