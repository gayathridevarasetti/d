import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Minus,
  Trophy,
  Zap,
} from 'lucide-react'
import { BASE_LEADERBOARD_STUDENTS } from '@/data/leaderboardData'
import { useAppState } from '@/context/AppStateContext'
import { QuestAvatar } from '@/components/avatars/QuestAvatar'
import { Badge, Card, PageHeader, Tabs } from '@/components/ui'
import { cn, formatNumber } from '@/lib/utils'
import type { LeaderboardStudent } from '@/types/app'

type LeaderboardMode = 'global' | 'college' | 'friends' | 'weekly' | 'subject'

const MODE_TABS = [
  { value: 'global', label: 'Global' },
  { value: 'college', label: 'College' },
  { value: 'friends', label: 'Friends' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'subject', label: 'Subject-wise' },
] as const

const SUBJECT_OPTIONS = [
  { id: 'dsa', label: 'DSA' },
  { id: 'os', label: 'Operating Systems' },
  { id: 'dbms', label: 'DBMS' },
  { id: 'cn', label: 'Computer Networks' },
  { id: 'maths', label: 'Mathematics' },
  { id: 'aiml', label: 'AI/ML' },
]

export function CompetePage() {
  const { state } = useAppState()
  const [mode, setMode] = useState<LeaderboardMode>('global')
  const [subjectId, setSubjectId] = useState('dsa')

  const combinedRows = useMemo<LeaderboardStudent[]>(() => {
    const currentUserRow: LeaderboardStudent = {
      id: 'current-user',
      name: state.profile.displayName,
      handle: `@${state.profile.username}`,
      college: state.profile.college,
      avatarId: state.selectedAvatarId,
      tone: 'primary',
      totalXp: state.lifetimeXp,
      weeklyXp: state.weeklyXp,
      subjectXp: state.subjectXp,
      isFriend: true,
      isSameCollege: true,
      rankDeltaGlobal: 1,
      rankDeltaWeekly: 2,
      isCurrentUser: true,
    }

    const peers = BASE_LEADERBOARD_STUDENTS.map((p) => ({
      ...p,
      isSameCollege: p.college.toLowerCase() === state.profile.college.toLowerCase(),
    }))

    return [...peers, currentUserRow]
  }, [state.profile, state.selectedAvatarId, state.lifetimeXp, state.weeklyXp, state.subjectXp])

  const rankedRows = useMemo(() => {
    let filtered = [...combinedRows]
    if (mode === 'college') {
      filtered = filtered.filter((s) => s.isSameCollege)
    } else if (mode === 'friends') {
      filtered = filtered.filter((s) => s.isFriend)
    }

    const scoreOf = (s: LeaderboardStudent) => {
      if (mode === 'weekly') return s.weeklyXp
      if (mode === 'subject') return s.subjectXp[subjectId] ?? 0
      return s.totalXp
    }

    return filtered
      .sort((a, b) => scoreOf(b) - scoreOf(a))
      .map((student, idx) => ({
        ...student,
        rank: idx + 1,
        score: scoreOf(student),
        delta: mode === 'weekly' ? student.rankDeltaWeekly : student.rankDeltaGlobal,
      }))
  }, [combinedRows, mode, subjectId])

  const userStanding = rankedRows.find((r) => r.isCurrentUser)
  const topThree = rankedRows.slice(0, 3)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 pb-8"
    >
      <PageHeader
        eyebrow={
          <>
            <Badge tone="amber" dot size="sm">
              Leaderboards Only
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              Demo sample rankings
            </Badge>
          </>
        }
        title="Compete"
        description="XP-based standings earned strictly from learning progress, quizzes, doubts, and peer explanations. No duels or brackets — just steady growth."
        actions={
          userStanding && (
            <Card variant="inset" padding="sm" className="flex items-center gap-3">
              <span className="font-mono text-xs text-text-tertiary">Your Rank</span>
              <span className="font-display text-lg font-bold text-accent-amber">
                #{userStanding.rank}
              </span>
              <Badge tone="primary" size="sm">
                {formatNumber(userStanding.score)} XP
              </Badge>
            </Card>
          )
        }
      />

      {/* Category Switcher */}
      <div className="space-y-3">
        <Tabs
          options={[...MODE_TABS]}
          value={mode}
          onChange={setMode}
          variant="pill"
          ariaLabel="Leaderboard categories"
        />

        {mode === 'subject' && (
          <div className="flex flex-wrap items-center gap-2">
            {SUBJECT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSubjectId(opt.id)}
                className={cn(
                  'h-8 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer',
                  subjectId === opt.id
                    ? 'border-accent-secondary/50 bg-accent-secondary-soft text-accent-secondary'
                    : 'border-border-subtle bg-surface text-text-secondary hover:bg-surface-elevated hover:text-text-primary',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Top 3 Podium Cards */}
      {topThree.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {topThree.map((student) => (
            <Card
              key={student.id}
              variant={student.rank === 1 ? 'accent' : 'default'}
              padding="md"
              className={cn(
                'flex items-center gap-4',
                student.rank === 1 && 'border-accent-amber/40',
                student.isCurrentUser && 'ring-1 ring-accent-primary/50',
              )}
            >
              <div className="relative shrink-0">
                <QuestAvatar
                  name={student.name}
                  avatarId={student.avatarId}
                  tone={student.tone}
                  size="lg"
                />
                <span
                  className={cn(
                    'absolute -top-1.5 -right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-surface font-mono text-[11px] font-bold',
                    student.rank === 1
                      ? 'bg-accent-amber text-void'
                      : student.rank === 2
                        ? 'bg-slate-300 text-void'
                        : 'bg-[#c98a5b] text-void',
                  )}
                >
                  {student.rank}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-text-primary truncate">
                    {student.name}
                  </p>
                  {student.isCurrentUser && (
                    <Badge tone="primary" size="sm">You</Badge>
                  )}
                </div>
                <p className="text-xs text-text-tertiary truncate">{student.college}</p>
                <p className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-accent-amber pt-1">
                  {student.rank === 1 ? <Trophy className="h-3.5 w-3.5" /> : <Award className="h-3.5 w-3.5" />}
                  {formatNumber(student.score)} XP
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Full Leaderboard Table */}
      <Card variant="default" padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-border-subtle bg-void/45 text-[11px] font-mono uppercase tracking-wider text-text-tertiary">
                <th className="px-4 py-3 w-16">Rank</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">College</th>
                <th className="px-4 py-3 text-right">
                  {mode === 'weekly' ? 'Weekly XP' : mode === 'subject' ? 'Subject XP' : 'Total XP'}
                </th>
                <th className="px-4 py-3 text-right w-24">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {rankedRows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    'transition-colors',
                    row.isCurrentUser
                      ? 'bg-accent-primary-soft/55 hover:bg-accent-primary-soft/75'
                      : 'hover:bg-surface-elevated/60',
                  )}
                >
                  <td className="px-4 py-3.5 font-mono text-sm font-semibold text-text-secondary">
                    <span className={cn(row.rank <= 3 && 'text-accent-amber')}>#{row.rank}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <QuestAvatar
                        name={row.name}
                        avatarId={row.avatarId}
                        tone={row.tone}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-text-primary truncate">
                            {row.name}
                          </span>
                          {row.isCurrentUser && (
                            <Badge tone="primary" size="sm">
                              You
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-text-tertiary">{row.handle}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-text-secondary">{row.college}</td>
                  <td className="px-4 py-3.5 text-right font-mono font-tabular text-sm font-semibold text-text-primary">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Zap className="h-3.5 w-3.5 text-accent-primary" />
                      {formatNumber(row.score)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs">
                    {row.delta > 0 ? (
                      <span className="inline-flex items-center gap-0.5 text-accent-mint">
                        <ArrowUpRight className="h-3.5 w-3.5" />+{row.delta}
                      </span>
                    ) : row.delta < 0 ? (
                      <span className="inline-flex items-center gap-0.5 text-accent-coral">
                        <ArrowDownRight className="h-3.5 w-3.5" />
                        {row.delta}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-text-tertiary">
                        <Minus className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </motion.div>
  )
}
