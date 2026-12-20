import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, LogIn, LogOut, Menu } from 'lucide-react'
import { ALL_NAV_ITEMS } from '@/config/navigation'
import { xpToLevel } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import { useAuth } from '@/context/AuthContext'
import { QuestAvatar } from '@/components/avatars/QuestAvatar'
import {
  Badge,
  IconButton,
  SearchInput,
  StreakIndicator,
  XpIndicator,
  useToast,
} from '@/components/ui'

export interface TopBarProps {
  onOpenMobileMenu: () => void
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { state } = useAppState()
  const { authStatus, logout, exitOfflineDemo } = useAuth()
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  const levelInfo = xpToLevel(state.lifetimeXp)

  const currentItem =
    ALL_NAV_ITEMS.find((item) =>
      location.pathname === '/'
        ? item.id === 'discover'
        : location.pathname.startsWith(item.path),
    ) ?? ALL_NAV_ITEMS[0]

  const filteredRoutes = query.trim()
    ? ALL_NAV_ITEMS.filter(
        (item) =>
          item.label.toLowerCase().includes(query.toLowerCase()) ||
          item.description.toLowerCase().includes(query.toLowerCase()),
      )
    : []

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
        setSearchOpen(true)
      }
      if (event.key === 'Escape') {
        setSearchOpen(false)
      }
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setSearchOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleSelectRoute = (path: string) => {
    navigate(path)
    setQuery('')
    setSearchOpen(false)
    searchRef.current?.blur()
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-canvas/85 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        <div className="lg:hidden">
          <IconButton
            label="Open navigation menu"
            variant="surface"
            size="md"
            onClick={onOpenMobileMenu}
          >
            <Menu className="h-4 w-4" />
          </IconButton>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="truncate font-display text-sm sm:text-[15px] font-semibold text-text-primary">
            {currentItem.label}
          </span>
          <Badge
            tone={authStatus === 'authenticated' ? 'mint' : 'amber'}
            variant="outline"
            size="sm"
            dot
            className="hidden sm:inline-flex"
          >
            {authStatus === 'authenticated' ? 'MySQL Live' : 'Offline Demo'}
          </Badge>
        </div>
      </div>

      {/* Center: quick route jump search */}
      <div ref={wrapperRef} className="relative hidden md:block w-full max-w-xs lg:max-w-sm">
        <SearchInput
          ref={searchRef}
          size="sm"
          value={query}
          onFocus={() => setSearchOpen(true)}
          onValueChange={(value) => {
            setQuery(value)
            setSearchOpen(true)
          }}
          shortcut="Ctrl K"
          placeholder="Jump to a section..."
          aria-label="Jump to a navigation section"
        />

        {searchOpen && query.trim().length > 0 && (
          <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 rounded-[14px] border border-border-default bg-surface-elevated p-1.5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.85)]">
            {filteredRoutes.length > 0 ? (
              <ul className="space-y-0.5" role="listbox">
                {filteredRoutes.map((route) => {
                  const Icon = route.icon
                  return (
                    <li key={route.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectRoute(route.path)}
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-surface-overlay cursor-pointer"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-accent-primary" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-text-primary truncate">
                            {route.label}
                          </p>
                          <p className="text-[11px] text-text-tertiary truncate">
                            {route.description}
                          </p>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="px-3 py-3 text-xs text-text-tertiary text-center">
                No matching sections for &ldquo;{query}&rdquo;
              </p>
            )}
          </div>
        )}
      </div>

      {/* Right: live synced XP, streak, notifications, and active avatar */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden xl:flex items-center gap-2">
          <XpIndicator xp={state.xp} level={levelInfo.level} compact />
          <StreakIndicator days={state.streakDays} compact />
        </div>

        <IconButton
          label="Recent notifications"
          variant="surface"
          size="md"
          dot={state.entertainmentUnlocked}
          onClick={() =>
            showToast({
              tone: state.entertainmentUnlocked ? 'success' : 'info',
              title: state.entertainmentUnlocked
                ? 'Entertainment break unlocked!'
                : `You have ${state.doubts.filter((d) => d.isCurrentUser).length} posted doubt(s)`,
              description: state.entertainmentUnlocked
                ? 'Open Entertainment from the sidebar whenever you want a quick break.'
                : 'Live XP updates, doubts, and replies sync locally across pages.',
            })
          }
        >
          <Bell className="h-4 w-4" />
        </IconButton>

        <IconButton
          label={authStatus === 'authenticated' ? 'Sign out' : 'Sign in with MySQL account'}
          variant="surface"
          size="md"
          onClick={() => {
            if (authStatus === 'authenticated') {
              void logout()
            } else {
              exitOfflineDemo()
            }
          }}
        >
          {authStatus === 'authenticated' ? (
            <LogOut className="h-4 w-4" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
        </IconButton>

        <button
          type="button"
          onClick={() => navigate('/profile')}
          aria-label="Open Profile"
          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas cursor-pointer"
        >
          <QuestAvatar
            name={state.profile.displayName}
            avatarId={state.selectedAvatarId}
            size="sm"
            status="online"
          />
        </button>
      </div>
    </header>
  )
}
