import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type CardVariant = 'default' | 'elevated' | 'inset' | 'interactive' | 'accent'
export type CardPadding = 'none' | 'sm' | 'md' | 'lg'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  padding?: CardPadding
  children?: ReactNode
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'bg-surface border border-border-subtle shadow-[var(--shadow-card)]',
  elevated: 'bg-surface-elevated border border-border-default shadow-[var(--shadow-elevated)]',
  inset: 'bg-void/65 border border-border-subtle',
  interactive:
    'bg-surface border border-border-subtle shadow-[var(--shadow-card)] transition-all duration-200 hover:bg-surface-elevated hover:border-border-default hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] cursor-pointer',
  accent:
    'bg-gradient-to-br from-accent-primary/14 via-surface to-surface border border-accent-primary/28 shadow-[var(--shadow-glow-primary)]',
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6 sm:p-7',
}

export function Card({
  variant = 'default',
  padding = 'md',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[16px] min-w-0',
        VARIANT_CLASSES[variant],
        PADDING_CLASSES[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title: string
  subtitle?: string
  action?: ReactNode
}

export function CardHeader({ title, subtitle, action, className, ...props }: CardHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-3 mb-4', className)} {...props}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold text-text-primary leading-snug">{title}</h3>
        {subtitle && (
          <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
