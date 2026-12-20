import { forwardRef, type ReactNode } from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'cyan'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
  children?: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-primary text-white border border-accent-primary/80 hover:bg-accent-primary-hover shadow-[0_1px_0_0_rgba(255,255,255,0.18)_inset,0_6px_20px_-10px_rgba(124,108,246,0.75)]',
  secondary:
    'bg-surface-elevated text-text-primary border border-border-default hover:bg-surface-overlay hover:border-border-strong',
  outline:
    'bg-transparent text-text-primary border border-border-default hover:bg-surface-elevated/70 hover:border-border-strong',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-surface-elevated/70 hover:text-text-primary',
  cyan:
    'bg-accent-secondary-soft text-accent-secondary border border-accent-secondary/35 hover:bg-accent-secondary/20 hover:border-accent-secondary/55',
  danger:
    'bg-accent-coral-soft text-accent-coral border border-accent-coral/35 hover:bg-accent-coral/20 hover:border-accent-coral/55',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-[10px] gap-1.5',
  md: 'h-10 px-4 text-sm rounded-[12px] gap-2',
  lg: 'h-11 px-5 text-sm rounded-[13px] gap-2.5',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    disabled,
    className,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  const isDisabled = disabled || isLoading

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      whileTap={isDisabled ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.12 }}
      className={cn(
        'inline-flex items-center justify-center font-medium whitespace-nowrap select-none transition-colors duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </motion.button>
  )
})
