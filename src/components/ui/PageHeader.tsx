import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface PageHeaderProps {
  eyebrow?: ReactNode
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-border-subtle',
        className,
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {eyebrow && <div className="flex items-center gap-2 flex-wrap">{eyebrow}</div>}
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-text-primary leading-tight">
          {title}
        </h1>
        {description && (
          <p className="max-w-2xl text-sm sm:text-[15px] text-text-secondary leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </header>
  )
}
