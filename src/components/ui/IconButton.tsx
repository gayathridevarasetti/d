import { forwardRef, type ReactNode } from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { cn } from '@/lib/utils'

export type IconButtonVariant = 'ghost' | 'surface' | 'primary' | 'danger'
export type IconButtonSize = 'sm' | 'md' | 'lg'

export interface IconButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  label: string
  variant?: IconButtonVariant
  size?: IconButtonSize
  active?: boolean
  dot?: boolean
  children: ReactNode
}

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-surface-elevated hover:text-text-primary',
  surface:
    'bg-surface text-text-secondary border border-border-subtle hover:bg-surface-elevated hover:text-text-primary hover:border-border-default',
  primary:
    'bg-accent-primary-soft text-accent-primary border border-accent-primary/30 hover:bg-accent-primary/22 hover:border-accent-primary/50',
  danger:
    'bg-accent-coral-soft text-accent-coral border border-accent-coral/30 hover:bg-accent-coral/22',
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'h-8 w-8 rounded-[9px]',
  md: 'h-9 w-9 rounded-[10px]',
  lg: 'h-11 w-11 rounded-[12px]',
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    label,
    variant = 'ghost',
    size = 'md',
    active = false,
    dot = false,
    disabled,
    className,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.94 }}
      transition={{ duration: 0.1 }}
      className={cn(
        'relative inline-flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        'disabled:opacity-45 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        active && 'bg-surface-elevated text-text-primary border-border-default',
        className,
      )}
      {...props}
    >
      {children}
      {dot && (
        <span
          className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-accent-coral ring-2 ring-surface"
          aria-hidden="true"
        />
      )}
    </motion.button>
  )
})
