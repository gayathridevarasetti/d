import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Database,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react'
import { Badge, BrandLogo, Button, Card, Tabs } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'

export function AuthPage() {
  const { backendStatus, dbErrorMessage, login, register, enterOfflineDemo, recheckBackend } =
    useAuth()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [college, setCollege] = useState('')
  const [branch, setBranch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      if (mode === 'login') {
        await login(email.trim(), password)
      } else {
        await register({
          email: email.trim(),
          username: username.trim(),
          password,
          displayName: displayName.trim(),
          college: college.trim() || undefined,
          branch: branch.trim() || undefined,
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh w-full bg-canvas text-text-primary surface-grid-bg flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/4 h-80 w-80 rounded-full bg-accent-primary/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full bg-accent-secondary/10 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="relative z-10 w-full max-w-md space-y-6"
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <BrandLogo size="lg" showTagline />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge
              tone={
                backendStatus === 'online'
                  ? 'mint'
                  : backendStatus === 'db-unavailable'
                    ? 'amber'
                    : 'coral'
              }
              size="sm"
              dot
            >
              {backendStatus === 'online'
                ? 'MySQL API Connected'
                : backendStatus === 'db-unavailable'
                  ? 'Backend Online · MySQL Needs Setup'
                  : 'Backend Offline'}
            </Badge>
          </div>
        </div>

        {/* Honest setup notice when backend or MySQL isn't ready yet */}
        {backendStatus !== 'online' && (
          <Card variant="inset" padding="sm" className="border-accent-amber/35 space-y-2">
            <div className="flex items-start gap-2.5 text-xs text-text-secondary">
              <AlertTriangle className="h-4 w-4 text-accent-amber shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-text-primary">
                  {backendStatus === 'db-unavailable'
                    ? 'MySQL credentials not configured yet'
                    : 'Backend server is not currently running'}
                </p>
                <p className="leading-relaxed">
                  {dbErrorMessage ||
                    'Start the backend (`cd backend && npm run dev`) and configure `backend/.env` with your local MySQL password to enable real database sessions.'}
                </p>
                <button
                  type="button"
                  onClick={() => void recheckBackend()}
                  className="text-accent-secondary hover:underline font-medium cursor-pointer"
                >
                  Retry connection check
                </button>
              </div>
            </div>
          </Card>
        )}

        <Card variant="default" padding="lg" className="space-y-5 border-border-default">
          <Tabs
            options={[
              { value: 'login', label: 'Sign In' },
              { value: 'register', label: 'Create Account' },
            ]}
            value={mode}
            onChange={(val) => {
              setMode(val)
              setError(null)
            }}
            variant="pill"
            className="w-full justify-center"
          />

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs text-text-secondary">
                    <span>Display Name</span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-text-secondary">
                    <span>Username</span>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-text-tertiary" />
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="aarav_quest"
                        className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 pl-9 pr-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
                      />
                    </div>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs text-text-secondary">
                    <span>College (optional)</span>
                    <input
                      type="text"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="VIT Vellore"
                      className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-text-secondary">
                    <span>Branch / Year</span>
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="CSE · 3rd Year"
                      className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
                    />
                  </label>
                </div>
              </>
            )}

            <label className="block space-y-1 text-xs text-text-secondary">
              <span>Email</span>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-text-tertiary" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="demo@stquest.local"
                  autoComplete="email"
                  className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 pl-9 pr-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
                />
              </div>
            </label>

            <label className="block space-y-1 text-xs text-text-secondary">
              <span>Password</span>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-text-tertiary" />
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : '••••••••'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 pl-9 pr-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
                />
              </div>
            </label>

            {error && (
              <div className="rounded-[10px] border border-accent-coral/35 bg-accent-coral-soft px-3 py-2 text-xs text-accent-coral">
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={submitting}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              {mode === 'login' ? 'Sign In with Cookie Session' : 'Create Student Account'}
            </Button>
          </form>

          <div className="pt-3 border-t border-border-subtle space-y-3">
            <div className="rounded-[10px] border border-border-subtle bg-void/50 px-3 py-2 text-[11px] text-text-tertiary flex items-start gap-2">
              <Database className="h-3.5 w-3.5 text-accent-secondary shrink-0 mt-0.5" />
              <span>
                Sessions use <strong className="text-text-secondary">HTTP-only cookies</strong> — no
                JWTs or passwords are stored in <code className="font-mono">localStorage</code>.
                Local seed demo: <code className="font-mono text-text-secondary">demo@stquest.local</code> /{' '}
                <code className="font-mono text-text-secondary">DemoQuest@2026</code>
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              fullWidth
              className="h-auto min-h-9 py-2 px-3 text-[11px] sm:text-xs whitespace-normal text-center leading-snug"
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-accent-amber" />}
              onClick={enterOfflineDemo}
            >
              Continue in Offline Demo Mode (localStorage only)
            </Button>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}
