import { useId } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

export interface TabOption<T extends string = string> {
  value: T
  label: string
  icon?: ReactNode
  badge?: string | number
}

export interface TabsProps<T extends string = string> {
  options: TabOption<T>[]
  value: T
  onChange: (value: T) => void
  variant?: 'pill' | 'underline'
  size?: 'sm' | 'md'
  className?: string
  ariaLabel?: string
}

export function Tabs<T extends string = string>({
  options,
  value,
  onChange,
  variant = 'pill',
  size = 'md',
  className,
  ariaLabel = 'Tabs',
}: TabsProps<T>) {
  const layoutId = useId()

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          'flex items-center gap-1 border-b border-border-subtle overflow-x-auto overflow-y-hidden',
          className,
        )}
      >
        {options.map((tab) => {
          const isActive = tab.value === value
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.value)}
              className={cn(
                'relative inline-flex items-center gap-2 whitespace-nowrap px-3.5 font-medium transition-colors cursor-pointer',
                size === 'sm' ? 'h-9 text-xs' : 'h-10 text-sm',
                isActive ? 'text-text-primary' : 'text-text-tertiary hover:text-text-secondary',
              )}
            >
              {tab.icon && <span className="inline-flex shrink-0">{tab.icon}</span>}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="rounded-full bg-surface-overlay px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                  {tab.badge}
                </span>
              )}
              {isActive && (
                <motion.span
                  layoutId={`tab-underline-${layoutId}`}
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-accent-primary"
                />
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-[12px] border border-border-subtle bg-void/70 p-1 overflow-x-auto',
        className,
      )}
    >
      {options.map((tab) => {
        const isActive = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={cn(
              'relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-[9px] font-medium transition-colors cursor-pointer z-0',
              size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3.5 text-xs sm:text-[13px]',
              isActive ? 'text-text-primary' : 'text-text-secondary hover:text-text-primary',
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`tab-pill-${layoutId}`}
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute inset-0 -z-10 rounded-[9px] bg-surface-elevated border border-border-default shadow-[0_1px_0_0_rgba(255,255,255,0.05)_inset]"
              />
            )}
            {tab.icon && <span className="inline-flex shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 font-mono text-[10px]',
                  isActive
                    ? 'bg-accent-primary-soft text-[#b4abff]'
                    : 'bg-surface-overlay text-text-tertiary',
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
