import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { AccentTone } from '@/types/navigation'

export type BadgeVariant = 'soft' | 'outline' | 'solid'
export type BadgeSize = 'sm' | 'md'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: AccentTone
  variant?: BadgeVariant
  size?: BadgeSize
  icon?: ReactNode
  dot?: boolean
  children: ReactNode
}

const SOFT_CLASSES: Record<AccentTone, string> = {
  primary: 'bg-accent-primary-soft text-[#b4abff] border-accent-primary/25',
  secondary: 'bg-accent-secondary-soft text-accent-secondary border-accent-secondary/25',
  mint: 'bg-accent-mint-soft text-accent-mint border-accent-mint/25',
  amber: 'bg-accent-amber-soft text-accent-amber border-accent-amber/25',
  coral: 'bg-accent-coral-soft text-accent-coral border-accent-coral/25',
  neutral: 'bg-surface-overlay text-text-secondary border-border-default',
}

const OUTLINE_CLASSES: Record<AccentTone, string> = {
  primary: 'bg-transparent text-[#b4abff] border-accent-primary/40',
  secondary: 'bg-transparent text-accent-secondary border-accent-secondary/40',
  mint: 'bg-transparent text-accent-mint border-accent-mint/40',
  amber: 'bg-transparent text-accent-amber border-accent-amber/40',
  coral: 'bg-transparent text-accent-coral border-accent-coral/40',
  neutral: 'bg-transparent text-text-secondary border-border-default',
}

const SOLID_CLASSES: Record<AccentTone, string> = {
  primary: 'bg-accent-primary text-white border-transparent',
  secondary: 'bg-accent-secondary text-void border-transparent',
  mint: 'bg-accent-mint text-void border-transparent',
  amber: 'bg-accent-amber text-void border-transparent',
  coral: 'bg-accent-coral text-void border-transparent',
  neutral: 'bg-text-primary text-void border-transparent',
}

const DOT_CLASSES: Record<AccentTone, string> = {
  primary: 'bg-accent-primary',
  secondary: 'bg-accent-secondary',
  mint: 'bg-accent-mint',
  amber: 'bg-accent-amber',
  coral: 'bg-accent-coral',
  neutral: 'bg-text-secondary',
}

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: 'h-5 px-2 text-[11px] gap-1',
  md: 'h-6 px-2.5 text-xs gap-1.5',
}

export function Badge({
  tone = 'neutral',
  variant = 'soft',
  size = 'md',
  icon,
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  const variantClasses =
    variant === 'solid'
      ? SOLID_CLASSES[tone]
      : variant === 'outline'
        ? OUTLINE_CLASSES[tone]
        : SOFT_CLASSES[tone]

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full border whitespace-nowrap select-none',
        variantClasses,
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', DOT_CLASSES[tone])} />}
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  )
}
