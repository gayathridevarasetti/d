import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, ApiClientError, setUnauthorizedHandler } from '@/lib/apiClient'

export type AuthStatus = 'checking' | 'authenticated' | 'offline-demo' | 'unauthenticated'
export type BackendHealthStatus = 'checking' | 'online' | 'db-unavailable' | 'offline'

export interface AuthUserSummary {
  id: number
  email: string
  username: string
  role: 'student' | 'admin'
  displayName: string
  selectedAvatarId?: string
}

interface AuthContextValue {
  authStatus: AuthStatus
  backendStatus: BackendHealthStatus
  dbErrorMessage: string | null
  user: AuthUserSummary | null
  login: (email: string, password: string) => Promise<void>
  register: (input: {
    email: string
    username: string
    password: string
    displayName: string
    college?: string
    branch?: string
    academicYear?: string
  }) => Promise<void>
  logout: () => Promise<void>
  enterOfflineDemo: () => void
  exitOfflineDemo: () => void
  recheckBackend: () => Promise<void>
}

const OFFLINE_DEMO_SESSION_KEY = 'st-quest-offline-demo-active'

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authStatus, setAuthStatus] = useState<AuthStatus>('checking')
  const [backendStatus, setBackendStatus] = useState<BackendHealthStatus>('checking')
  const [dbErrorMessage, setDbErrorMessage] = useState<string | null>(null)
  const [user, setUser] = useState<AuthUserSummary | null>(null)

  const checkHealthAndSession = useCallback(async () => {
    setBackendStatus('checking')
    setDbErrorMessage(null)

    try {
      const health = await api.health()
      if (health.database.ok) {
        setBackendStatus('online')
      } else {
        setBackendStatus('db-unavailable')
        setDbErrorMessage(health.database.error ?? 'MySQL connection failed.')
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 503) {
        setBackendStatus('db-unavailable')
        setDbErrorMessage('MySQL database is not connected yet. Configure backend/.env.')
      } else {
        setBackendStatus('offline')
        setDbErrorMessage(
          'Backend API server is unreachable on port 4000. Run `cd backend && npm run dev`.',
        )
      }
    }

    // Attempt cookie-based session restoration
    try {
      const meRes = await api.auth.me()
      const raw = meRes.user
      setUser({
        id: Number(raw.id),
        email: String(raw.email ?? ''),
        username: String(raw.username ?? ''),
        role: (raw.role as 'student' | 'admin') ?? 'student',
        displayName: String(raw.display_name ?? raw.displayName ?? raw.username ?? 'Student'),
        selectedAvatarId: raw.selected_avatar_id ? String(raw.selected_avatar_id) : undefined,
      })
      sessionStorage.removeItem(OFFLINE_DEMO_SESSION_KEY)
      setAuthStatus('authenticated')
      return
    } catch {
      setUser(null)
    }

    if (sessionStorage.getItem(OFFLINE_DEMO_SESSION_KEY) === 'true') {
      setAuthStatus('offline-demo')
    } else {
      setAuthStatus('unauthenticated')
    }
  }, [])

  useEffect(() => {
    void checkHealthAndSession()
  }, [checkHealthAndSession])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
      setAuthStatus('unauthenticated')
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.auth.login({ email, password })
    sessionStorage.removeItem(OFFLINE_DEMO_SESSION_KEY)
    setUser(res.user)
    setAuthStatus('authenticated')
  }, [])

  const register = useCallback(
    async (input: {
      email: string
      username: string
      password: string
      displayName: string
      college?: string
      branch?: string
      academicYear?: string
    }) => {
      const res = await api.auth.register(input)
      sessionStorage.removeItem(OFFLINE_DEMO_SESSION_KEY)
      setUser(res.user)
      setAuthStatus('authenticated')
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      if (authStatus === 'authenticated') {
        await api.auth.logout()
      }
    } catch {
      // Clear local auth view cleanly even if backend is offline
    }
    sessionStorage.removeItem(OFFLINE_DEMO_SESSION_KEY)
    setUser(null)
    setAuthStatus('unauthenticated')
  }, [authStatus])

  const enterOfflineDemo = useCallback(() => {
    sessionStorage.setItem(OFFLINE_DEMO_SESSION_KEY, 'true')
    setAuthStatus('offline-demo')
  }, [])

  const exitOfflineDemo = useCallback(() => {
    sessionStorage.removeItem(OFFLINE_DEMO_SESSION_KEY)
    setAuthStatus('unauthenticated')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      authStatus,
      backendStatus,
      dbErrorMessage,
      user,
      login,
      register,
      logout,
      enterOfflineDemo,
      exitOfflineDemo,
      recheckBackend: checkHealthAndSession,
    }),
    [
      authStatus,
      backendStatus,
      dbErrorMessage,
      user,
      login,
      register,
      logout,
      enterOfflineDemo,
      exitOfflineDemo,
      checkHealthAndSession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
