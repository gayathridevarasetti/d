import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Clock,
  Orbit,
  PlaySquare,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react'
import { ARENA_SUBJECTS, getTopicById } from '@/data/arenaData'
import { ENTERTAINMENT_UNLOCK_SECONDS, formatCountdown, makeLevelKey, xpToLevel } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  PageHeader,
  ProgressBar,
  ProgressRing,
  StreakIndicator,
  XpIndicator,
} from '@/components/ui'

export function DiscoverPage() {
  const navigate = useNavigate()
  const { state, remainingEntertainmentSeconds } = useAppState()
  const levelInfo = xpToLevel(state.lifetimeXp)

  const arraysTopic = getTopicById('dsa', 'arrays')!
  const arraysCleared = arraysTopic.levels.filter(
    (lvl) => state.levelProgress[makeLevelKey('dsa', 'arrays', lvl.id)]?.completed,
  ).length
  const nextArraysLevel =
    arraysTopic.levels.find(
      (lvl) => !state.levelProgress[makeLevelKey('dsa', 'arrays', lvl.id)]?.completed,
    ) ?? arraysTopic.levels[0]

  const breakPct = Math.min(
    100,
    Math.round((state.activeUsageSeconds / ENTERTAINMENT_UNLOCK_SECONDS) * 100),
  )

  const unansweredCount = state.doubts.filter((d) => d.answers.length === 0).length
  const myDoubtsCount = state.doubts.filter((d) => d.isCurrentUser).length

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6 pb-8"
    >
      <PageHeader
        eyebrow={
          <>
            <Badge tone="primary" dot size="sm">
              Welcome back
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              {state.profile.college} · {state.profile.academicYear}
            </Badge>
          </>
        }
        title={`Ready for 5 minutes, ${state.profile.displayName.split(' ')[0]}?`}
        description="Pick up where you left off on the Arrays level map, solve a peer doubt for bonus XP, or check your leaderboard momentum."
        actions={
          <>
            <XpIndicator xp={state.xp} level={levelInfo.level} />
            <StreakIndicator days={state.streakDays} />
          </>
        }
      />

      {/* Primary Hero + Break Progress */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card
          variant="accent"
          padding="lg"
          className="lg:col-span-8 flex flex-col justify-between gap-6 relative overflow-hidden surface-grid-bg"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="secondary" dot size="sm">
                Continue Learning
              </Badge>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-text-tertiary">
                <Clock className="h-3.5 w-3.5" /> {nextArraysLevel.estimatedMinutes} min
              </span>
            </div>
            <h2 className="text-2xl font-bold text-text-primary leading-tight">
              DSA · Arrays — Level {nextArraysLevel.number}: {nextArraysLevel.title}
            </h2>
            <p className="text-sm text-text-secondary max-w-xl leading-relaxed">
              {nextArraysLevel.subtitle}. Clear this milestone on your S-curve progression map to
              unlock the next level automatically.
            </p>
          </div>

          <div className="space-y-4">
            <ProgressBar
              label={`Arrays journey (${arraysCleared}/${arraysTopic.levels.length} cleared)`}
              value={Math.round((arraysCleared / arraysTopic.levels.length) * 100)}
              tone="secondary"
              showPercent
              size="sm"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="primary"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate(`/arena/dsa/arrays/${nextArraysLevel.id}`)}
              >
                Play Level {nextArraysLevel.number}
              </Button>
              <Button variant="secondary" onClick={() => navigate('/arena/dsa/arrays')}>
                Open Level Map
              </Button>
            </div>
          </div>
        </Card>

        <Card
          variant="default"
          padding="lg"
          className="lg:col-span-4 flex flex-col items-center justify-between text-center gap-4"
        >
          <div className="space-y-1">
            <Badge tone={state.entertainmentUnlocked ? 'mint' : 'coral'} size="sm" dot>
              {state.entertainmentUnlocked ? 'Break Unlocked' : '5-Min Break Timer'}
            </Badge>
            <h3 className="text-base font-semibold text-text-primary pt-1">
              Student Tribe Entertainment
            </h3>
          </div>

          <ProgressRing
            value={breakPct}
            size={112}
            strokeWidth={7}
            tone={state.entertainmentUnlocked ? 'mint' : 'coral'}
            label={
              state.entertainmentUnlocked
                ? 'READY'
                : formatCountdown(remainingEntertainmentSeconds)
            }
            sublabel={state.entertainmentUnlocked ? 'Unlocked' : 'Left'}
          />

          <p className="text-xs text-text-secondary leading-relaxed">
            {state.entertainmentUnlocked
              ? 'You hit 5 minutes of active engagement. Your break feed is open!'
              : 'Stay engaged on any page — your Student Tribe break unlocks automatically.'}
          </p>

          <Button
            variant={state.entertainmentUnlocked ? 'primary' : 'outline'}
            size="sm"
            fullWidth
            leftIcon={<PlaySquare className="h-4 w-4" />}
            onClick={() => navigate('/entertainment')}
          >
            {state.entertainmentUnlocked ? 'Open Break Feed' : 'View Countdown'}
          </Button>
        </Card>
      </div>

      {/* Quick Connected Actions */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card
          variant="interactive"
          padding="md"
          className="flex flex-col gap-3"
          onClick={() => navigate('/community?tab=solve')}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-accent-primary-soft text-accent-primary border border-accent-primary/30">
              <Users className="h-5 w-5" />
            </span>
            <Badge tone="amber" size="sm">
              {unansweredCount} open
            </Badge>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Help Peers in Community</h3>
            <p className="mt-1 text-xs text-text-secondary leading-relaxed">
              Answer unanswered doubts for +25 XP or check your {myDoubtsCount} posted doubt
              {myDoubtsCount === 1 ? '' : 's'}.
            </p>
          </div>
        </Card>

        <Card
          variant="interactive"
          padding="md"
          className="flex flex-col gap-3"
          onClick={() => navigate('/compete')}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-accent-amber-soft text-accent-amber border border-accent-amber/30">
              <Trophy className="h-5 w-5" />
            </span>
            <Badge tone="mint" size="sm">
              +{state.weeklyXp} wk
            </Badge>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Leaderboard Standings</h3>
            <p className="mt-1 text-xs text-text-secondary leading-relaxed">
              Track global, college, friends, weekly, and subject-wise XP rankings.
            </p>
          </div>
        </Card>

        <Card
          variant="interactive"
          padding="md"
          className="flex flex-col gap-3"
          onClick={() => navigate('/profile')}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-accent-secondary-soft text-accent-secondary border border-accent-secondary/30">
              <Sparkles className="h-5 w-5" />
            </span>
            <Badge tone="secondary" size="sm">
              {state.ownedAvatarIds.length} owned
            </Badge>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text-primary">XP Avatar Shop</h3>
            <p className="mt-1 text-xs text-text-secondary leading-relaxed">
              Unlock futuristic geometric avatars with earned XP and equip them everywhere.
            </p>
          </div>
        </Card>
      </div>

      {/* Selected Subject Worlds Snapshot */}
      <Card variant="default" padding="md">
        <CardHeader
          title="Your Active Subject Worlds"
          subtitle="Click any subject to jump straight into its Learning Worlds."
          action={
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/arena')}
            >
              All Arena Subjects
            </Button>
          }
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ARENA_SUBJECTS.filter((s) => state.profile.selectedSubjects.includes(s.id)).map(
            (subject) => {
              const total = subject.topics.reduce((sum, t) => sum + t.levels.length, 0)
              const done = subject.topics.reduce(
                (sum, t) =>
                  sum +
                  t.levels.filter(
                    (lvl) =>
                      state.levelProgress[makeLevelKey(subject.id, t.id, lvl.id)]?.completed,
                  ).length,
                0,
              )
              const pct = total > 0 ? Math.round((done / total) * 100) : 0
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => navigate(`/arena/${subject.id}`)}
                  className="flex flex-col gap-2.5 rounded-[12px] border border-border-subtle bg-void/45 p-3.5 text-left transition-colors hover:bg-surface-elevated hover:border-border-default cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-text-primary">
                      <Orbit className="h-4 w-4 text-accent-secondary" />
                      {subject.name}
                    </span>
                    <span className="font-mono text-[11px] text-text-tertiary">{pct}%</span>
                  </div>
                  <ProgressBar value={pct} tone={subject.tone} size="sm" />
                </button>
              )
            },
          )}
        </div>
      </Card>
    </motion.div>
  )
}
