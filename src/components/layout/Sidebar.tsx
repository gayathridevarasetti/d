import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { BRAND_META, DESIGN_SYSTEM_ITEM, NAV_GROUPS, NAV_ITEMS } from '@/config/navigation'
import { formatCountdown } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import { BrandLogo, IconButton } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { NavItem } from '@/types/navigation'

export interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

function SidebarNavLink({
  item,
  collapsed,
  badgeOverride,
  badgeTone,
  onClick,
}: {
  item: NavItem
  collapsed: boolean
  badgeOverride?: string
  badgeTone?: 'mint' | 'coral' | 'secondary'
  onClick?: () => void
}) {
  const location = useLocation()
  const isActive =
    item.path === '/discover'
      ? location.pathname === '/' || location.pathname.startsWith('/discover')
      : location.pathname.startsWith(item.path)
  const Icon = item.icon
  const badgeLabel = badgeOverride ?? item.statusLabel

  return (
    <NavLink
      to={item.path}
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={cn(
        'group relative flex items-center rounded-[11px] transition-colors duration-150 select-none',
        collapsed ? 'h-10 w-10 justify-center mx-auto' : 'h-9 px-3 gap-2.5',
        isActive
          ? 'text-text-primary'
          : 'text-text-secondary hover:text-text-primary hover:bg-surface-elevated/60',
      )}
    >
      {isActive && (
        <motion.span
          layoutId={onClick ? 'mobile-sidebar-active' : 'desktop-sidebar-active'}
          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
          className="absolute inset-0 rounded-[11px] bg-accent-primary-soft border border-accent-primary/28 shadow-[0_1px_0_0_rgba(255,255,255,0.05)_inset]"
          aria-hidden="true"
        />
      )}

      <Icon
        className={cn(
          'relative z-10 h-[17px] w-[17px] shrink-0 transition-colors',
          isActive ? 'text-accent-primary' : 'text-text-tertiary group-hover:text-text-secondary',
        )}
        aria-hidden="true"
      />

      {!collapsed && (
        <>
          <span className="relative z-10 truncate text-[13.5px] font-medium flex-1">
            {item.label}
          </span>
          {badgeLabel && (
            <span
              className={cn(
                'relative z-10 rounded-full border px-1.5 py-0.5 font-mono text-[10px]',
                badgeTone === 'mint'
                  ? 'border-accent-mint/35 bg-accent-mint-soft text-accent-mint'
                  : badgeTone === 'coral'
                    ? 'border-accent-coral/35 bg-accent-coral-soft text-accent-coral'
                    : 'border-border-subtle bg-surface-overlay text-accent-secondary',
              )}
            >
              {badgeLabel}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

function SidebarContent({
  collapsed,
  onToggleCollapse,
  isMobile,
  onCloseMobile,
}: {
  collapsed: boolean
  onToggleCollapse?: () => void
  isMobile?: boolean
  onCloseMobile?: () => void
}) {
  const { state, remainingEntertainmentSeconds } = useAppState()

  return (
    <div className="flex h-full flex-col bg-sidebar border-r border-border-subtle">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-border-subtle px-4',
          collapsed ? 'justify-center px-2' : 'justify-between',
        )}
      >
        <NavLink
          to="/discover"
          onClick={isMobile ? onCloseMobile : undefined}
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/50"
        >
          <BrandLogo size="md" collapsed={collapsed} />
        </NavLink>

        {isMobile && onCloseMobile && (
          <IconButton label="Close navigation" variant="ghost" size="sm" onClick={onCloseMobile}>
            <X className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      {/* Navigation scroll area */}
      <nav
        aria-label="Primary navigation"
        className={cn('flex-1 overflow-y-auto py-4 space-y-5', collapsed ? 'px-2' : 'px-3')}
      >
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group.id)
          if (items.length === 0) return null
          return (
            <div key={group.id} className="space-y-1">
              {!collapsed ? (
                <p className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-text-tertiary">
                  {group.label}
                </p>
              ) : (
                <div className="mx-3 my-2 h-px bg-border-subtle" aria-hidden="true" />
              )}
              {items.map((item) => {
                const isEntertainment = item.id === 'entertainment'
                return (
                  <SidebarNavLink
                    key={item.id}
                    item={item}
                    collapsed={collapsed}
                    badgeOverride={
                      isEntertainment
                        ? state.entertainmentUnlocked
                          ? 'OPEN'
                          : formatCountdown(remainingEntertainmentSeconds)
                        : undefined
                    }
                    badgeTone={
                      isEntertainment
                        ? state.entertainmentUnlocked
                          ? 'mint'
                          : 'coral'
                        : undefined
                    }
                    onClick={isMobile ? onCloseMobile : undefined}
                  />
                )
              })}
            </div>
          )
        })}

        {/* Preserved Design System link */}
        <div className="space-y-1 pt-2 border-t border-border-subtle">
          <SidebarNavLink
            item={DESIGN_SYSTEM_ITEM}
            collapsed={collapsed}
            onClick={isMobile ? onCloseMobile : undefined}
          />
        </div>
      </nav>

      {/* Footer metadata & desktop collapse control */}
      <div className="shrink-0 border-t border-border-subtle p-3">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2 rounded-[12px] border border-border-subtle bg-void/50 px-3 py-2.5">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-accent-secondary">
                {BRAND_META.challengeCode}
              </p>
              <p className="truncate text-[11px] text-text-tertiary mt-0.5">
                {BRAND_META.stepLabel}
              </p>
            </div>
            {!isMobile && onToggleCollapse && (
              <IconButton
                label="Collapse sidebar"
                variant="ghost"
                size="sm"
                onClick={onToggleCollapse}
              >
                <PanelLeftClose className="h-4 w-4" />
              </IconButton>
            )}
          </div>
        ) : (
          !isMobile &&
          onToggleCollapse && (
            <div className="flex justify-center">
              <IconButton
                label="Expand sidebar"
                variant="ghost"
                size="sm"
                onClick={onToggleCollapse}
              >
                <PanelLeftOpen className="h-4 w-4" />
              </IconButton>
            </div>
          )
        )}
      </div>
    </div>
  )
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 ease-out sticky top-0 h-dvh',
          collapsed ? 'w-[68px]' : 'w-[252px]',
        )}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onCloseMobile}
              className="absolute inset-0 bg-void/75 backdrop-blur-sm"
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 h-dvh w-[272px] max-w-[85vw] shadow-[0_0_50px_rgba(0,0,0,0.85)]"
            >
              <SidebarContent collapsed={false} isMobile onCloseMobile={onCloseMobile} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
