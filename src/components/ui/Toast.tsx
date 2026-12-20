import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ToastTone = 'info' | 'success' | 'warning' | 'xp'

export interface ToastInput {
  title: string
  description?: string
  tone?: ToastTone
  durationMs?: number
}

interface ToastItem extends ToastInput {
  id: string
  tone: ToastTone
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void
  dismissToast: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TONE_META: Record<ToastTone, { icon: typeof Info; accent: string; border: string }> = {
  info: {
    icon: Info,
    accent: 'text-accent-secondary',
    border: 'border-accent-secondary/30',
  },
  success: {
    icon: CheckCircle2,
    accent: 'text-accent-mint',
    border: 'border-accent-mint/30',
  },
  warning: {
    icon: AlertTriangle,
    accent: 'text-accent-amber',
    border: 'border-accent-amber/30',
  },
  xp: {
    icon: Zap,
    accent: 'text-accent-primary',
    border: 'border-accent-primary/35',
  },
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const counterRef = useRef(0)

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback(
    ({ durationMs = 3600, tone = 'info', ...rest }: ToastInput) => {
      counterRef.current += 1
      const id = `toast-${counterRef.current}`
      setToasts((prev) => [...prev.slice(-3), { id, tone, ...rest }])
      window.setTimeout(() => {
        dismissToast(id)
      }, durationMs)
    },
    [dismissToast],
  )

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2.5"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const meta = TONE_META[toast.tone]
            const Icon = meta.icon
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  'pointer-events-auto flex items-start gap-3 rounded-[14px] border bg-surface-elevated/95 px-4 py-3 backdrop-blur-md shadow-[0_16px_38px_-14px_rgba(0,0,0,0.85)]',
                  meta.border,
                )}
              >
                <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', meta.accent)} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-text-primary leading-snug">
                    {toast.title}
                  </p>
                  {toast.description && (
                    <p className="mt-0.5 text-xs text-text-secondary leading-relaxed">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-surface-overlay hover:text-text-primary transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return ctx
}
