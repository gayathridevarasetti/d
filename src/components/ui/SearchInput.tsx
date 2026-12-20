import { forwardRef, type InputHTMLAttributes } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  value: string
  onValueChange: (value: string) => void
  shortcut?: string
  size?: 'sm' | 'md'
  containerClassName?: string
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  {
    value,
    onValueChange,
    shortcut,
    size = 'md',
    placeholder = 'Search quests, concepts, or squads...',
    containerClassName,
    className,
    disabled,
    ...props
  },
  ref,
) {
  return (
    <div
      className={cn(
        'relative flex items-center w-full rounded-[11px] border border-border-subtle bg-void/65 transition-colors duration-150',
        'focus-within:border-accent-primary/55 focus-within:bg-surface focus-within:shadow-[0_0_0_3px_rgba(124,108,246,0.16)]',
        disabled && 'opacity-50 cursor-not-allowed',
        size === 'sm' ? 'h-9' : 'h-10',
        containerClassName,
      )}
    >
      <Search
        className="ml-3 h-4 w-4 text-text-tertiary shrink-0 pointer-events-none"
        aria-hidden="true"
      />
      <input
        ref={ref}
        type="search"
        value={value}
        disabled={disabled}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'h-full w-full min-w-0 bg-transparent px-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none',
          '[&::-webkit-search-cancel-button]:hidden',
          className,
        )}
        {...props}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onValueChange('')}
          aria-label="Clear search"
          className="mr-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-surface-elevated hover:text-text-primary transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        shortcut && (
          <kbd className="mr-2.5 hidden sm:inline-flex shrink-0 items-center rounded-[6px] border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-text-tertiary">
            {shortcut}
          </kbd>
        )
      )}
    </div>
  )
})
