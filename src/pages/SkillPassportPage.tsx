import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
} from 'lucide-react'
import { ARENA_SUBJECTS } from '@/data/arenaData'
import { formatRelativeTime, makeLevelKey, xpToLevel } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import { Badge, Button, Card, CardHeader, PageHeader, ProgressBar, ProgressRing } from '@/components/ui'
import { cn, formatNumber } from '@/lib/utils'

type SkillStatus = 'Mastered' | 'Learning' | 'Not Started'

export function SkillPassportPage() {
  const navigate = useNavigate()
  const { state } = useAppState()
  const levelInfo = xpToLevel(state.lifetimeXp)

  // Strictly derived from actual completed levels & quiz stars — ZERO random percentages.
  const skillSummary = useMemo(() => {
    const subjects = ARENA_SUBJECTS.map((subject) => {
      const topics = subject.topics.map((topic) => {
        const totalLevels = topic.levels.length
        let completedLevels = 0
        let earnedStars = 0
        let totalCorrect = 0
        let totalQuestions = 0

        for (const lvl of topic.levels) {
          const entry = state.levelProgress[makeLevelKey(subject.id, topic.id, lvl.id)]
          if (entry?.completed) {
            completedLevels += 1
            earnedStars += entry.stars
            totalCorrect += entry.bestScore
            totalQuestions += entry.totalQuestions
          }
        }

        const pct = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0
        const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : null
        const status: SkillStatus =
          completedLevels === totalLevels && totalLevels > 0
            ? 'Mastered'
            : completedLevels > 0
              ? 'Learning'
              : 'Not Started'

        return {
          ...topic,
          totalLevels,
          completedLevels,
          earnedStars,
          maxStars: totalLevels * 3,
          pct,
          accuracy,
          status,
        }
      })

      const totalLevels = topics.reduce((s, t) => s + t.totalLevels, 0)
      const completedLevels = topics.reduce((s, t) => s + t.completedLevels, 0)
      const pct = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0
      const masteredTopics = topics.filter((t) => t.status === 'Mastered').length
      const status: SkillStatus =
        completedLevels === totalLevels && totalLevels > 0
          ? 'Mastered'
          : completedLevels > 0
            ? 'Learning'
            : 'Not Started'

      return {
        id: subject.id,
        name: subject.name,
        shortName: subject.shortName,
        tone: subject.tone,
        xp: state.subjectXp[subject.id] ?? 0,
        totalLevels,
        completedLevels,
        masteredTopics,
        pct,
        status,
        topics,
      }
    })

    const allTopics = subjects.flatMap((s) =>
      s.topics.map((t) => ({ ...t, subjectId: s.id, subjectName: s.name })),
    )

    const totalLevelsAll = allTopics.reduce((s, t) => s + t.totalLevels, 0)
    const completedLevelsAll = allTopics.reduce((s, t) => s + t.completedLevels, 0)
    const totalStars = allTopics.reduce((s, t) => s + t.earnedStars, 0)
    const strengths = allTopics
      .filter((t) => t.completedLevels > 0)
      .sort((a, b) => b.pct - a.pct || (b.accuracy ?? 0) - (a.accuracy ?? 0))
      .slice(0, 3)

    const needsFocus = allTopics
      .filter(
        (t) =>
          t.status !== 'Mastered' &&
          state.profile.selectedSubjects.includes(t.subjectId),
      )
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 4)

    return {
      subjects,
      overallPct: totalLevelsAll > 0 ? Math.round((completedLevelsAll / totalLevelsAll) * 100) : 0,
      completedLevelsAll,
      totalLevelsAll,
      totalStars,
      masteredCount: allTopics.filter((t) => t.status === 'Mastered').length,
      learningCount: allTopics.filter((t) => t.status === 'Learning').length,
      strengths,
      needsFocus,
    }
  }, [state.levelProgress, state.profile.selectedSubjects, state.subjectXp])

  const achievements = [
    {
      label: 'Active Explorer',
      desc: `${skillSummary.completedLevelsAll} Arena level(s) cleared`,
      unlocked: skillSummary.completedLevelsAll >= 2,
    },
    {
      label: 'Star Precision',
      desc: `${skillSummary.totalStars} star(s) earned across quizzes`,
      unlocked: skillSummary.totalStars >= 5,
    },
    {
      label: 'Consistent Habit',
      desc: `${state.streakDays}-day active streak`,
      unlocked: state.streakDays >= 5,
    },
    {
      label: 'Knowledge Sharer',
      desc: 'Contributed a peer answer in Community',
      unlocked: state.doubts.some((d) => d.answers.some((a) => a.isCurrentUser)),
    },
  ]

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
            <Badge tone="mint" dot size="sm">
              Verified Progress Map
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              Derived from real attempts
            </Badge>
          </>
        }
        title="Skill Passport"
        description="Every percentage below is computed directly from your completed Learning Arena levels and quiz scores — click any skill or topic to jump straight into practice."
        actions={
          <Button
            variant="primary"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={() => navigate('/arena')}
          >
            Open Learning Arena
          </Button>
        }
      />

      {/* Overall Passport Summary */}
      <Card variant="accent" padding="lg" className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5 flex items-center gap-5">
          <ProgressRing
            value={skillSummary.overallPct}
            size={104}
            strokeWidth={8}
            tone="mint"
            label={`${skillSummary.overallPct}%`}
            sublabel="Overall"
          />
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-wider text-accent-mint">
              Level {levelInfo.level} Passport
            </p>
            <h2 className="text-xl font-bold text-text-primary">{state.profile.displayName}</h2>
            <p className="text-xs text-text-secondary">
              {state.profile.college} · {state.profile.branch}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-[12px] border border-border-subtle bg-void/50 p-3">
            <p className="text-[11px] text-text-tertiary">Levels Cleared</p>
            <p className="mt-1 font-display text-xl font-bold text-text-primary font-tabular">
              {skillSummary.completedLevelsAll}/{skillSummary.totalLevelsAll}
            </p>
          </div>
          <div className="rounded-[12px] border border-border-subtle bg-void/50 p-3">
            <p className="text-[11px] text-text-tertiary">Stars Earned</p>
            <p className="mt-1 font-display text-xl font-bold text-accent-amber font-tabular inline-flex items-center gap-1">
              <Star className="h-4 w-4 fill-accent-amber" />
              {skillSummary.totalStars}
            </p>
          </div>
          <div className="rounded-[12px] border border-border-subtle bg-void/50 p-3">
            <p className="text-[11px] text-text-tertiary">Active Topics</p>
            <p className="mt-1 font-display text-xl font-bold text-accent-secondary font-tabular">
              {skillSummary.learningCount}
            </p>
          </div>
          <div className="rounded-[12px] border border-border-subtle bg-void/50 p-3">
            <p className="text-[11px] text-text-tertiary">Mastered</p>
            <p className="mt-1 font-display text-xl font-bold text-accent-mint font-tabular">
              {skillSummary.masteredCount}
            </p>
          </div>
        </div>
      </Card>

      {/* Strengths & Focus Areas */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card variant="default" padding="md">
          <CardHeader
            title="Current Strengths"
            subtitle="Topics where you completed levels with strong quiz accuracy."
            action={<TrendingUp className="h-4 w-4 text-accent-mint" />}
          />
          {skillSummary.strengths.length === 0 ? (
            <p className="text-xs text-text-tertiary">Complete your first Learning Arena level to surface strengths.</p>
          ) : (
            <div className="space-y-3">
              {skillSummary.strengths.map((topic) => (
                <button
                  key={`${topic.subjectId}-${topic.id}`}
                  type="button"
                  onClick={() => navigate(`/arena/${topic.subjectId}/${topic.id}`)}
                  className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-border-subtle bg-void/45 px-3.5 py-3 text-left hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-primary truncate">
                      {topic.subjectName} · {topic.name}
                    </p>
                    <p className="text-[11px] font-mono text-text-tertiary">
                      {topic.completedLevels}/{topic.totalLevels} levels
                      {topic.accuracy !== null ? ` · ${topic.accuracy}% best accuracy` : ''}
                    </p>
                  </div>
                  <Badge tone="mint" size="sm">
                    {topic.pct}%
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card variant="default" padding="md">
          <CardHeader
            title="Recommended Focus"
            subtitle="Prioritised subject topics still early or not yet started."
            action={<Target className="h-4 w-4 text-accent-amber" />}
          />
          <div className="space-y-3">
            {skillSummary.needsFocus.map((topic) => (
              <button
                key={`${topic.subjectId}-${topic.id}`}
                type="button"
                onClick={() => navigate(`/arena/${topic.subjectId}/${topic.id}`)}
                className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-border-subtle bg-void/45 px-3.5 py-3 text-left hover:bg-surface-elevated transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary truncate">
                    {topic.subjectName} · {topic.name}
                  </p>
                  <p className="text-[11px] font-mono text-text-tertiary">
                    {topic.status} · Click to launch level map
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-text-tertiary shrink-0" />
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Complete Skill Matrix by Subject */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-text-primary">Subject &amp; Topic Progression Map</h2>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Click any subject or topic pill to open its Learning Arena world.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {skillSummary.subjects.map((subject) => (
            <Card key={subject.id} variant="default" padding="md" className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/arena/${subject.id}`)}
                  className="text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-text-primary group-hover:text-accent-primary transition-colors">
                      {subject.name}
                    </h3>
                    <ArrowRight className="h-3.5 w-3.5 text-text-tertiary group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <p className="text-[11px] font-mono text-text-tertiary mt-0.5">
                    {formatNumber(subject.xp)} XP · {subject.completedLevels}/{subject.totalLevels} levels
                  </p>
                </button>
                <Badge
                  tone={
                    subject.status === 'Mastered'
                      ? 'mint'
                      : subject.status === 'Learning'
                        ? subject.tone
                        : 'neutral'
                  }
                  size="sm"
                >
                  {subject.status}
                </Badge>
              </div>

              <ProgressBar value={subject.pct} tone={subject.status === 'Mastered' ? 'mint' : subject.tone} showPercent size="sm" />

              <div className="flex flex-wrap gap-2">
                {subject.topics.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => navigate(`/arena/${subject.id}/${topic.id}`)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-[9px] border px-2.5 py-1.5 text-xs transition-colors cursor-pointer',
                      topic.status === 'Mastered'
                        ? 'border-accent-mint/35 bg-accent-mint-soft text-accent-mint hover:bg-accent-mint/20'
                        : topic.status === 'Learning'
                          ? 'border-accent-primary/35 bg-accent-primary-soft text-[#c4bcff] hover:bg-accent-primary/25'
                          : 'border-border-subtle bg-void/45 text-text-secondary hover:bg-surface-elevated hover:text-text-primary',
                    )}
                  >
                    {topic.status === 'Mastered' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : topic.status === 'Learning' ? (
                      <Sparkles className="h-3 w-3" />
                    ) : null}
                    <span>{topic.name}</span>
                    <span className="font-mono text-[10px] opacity-80">{topic.pct}%</span>
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Achievements & Recent Learning History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card variant="default" padding="md">
          <CardHeader title="Derived Achievements" subtitle="Unlocked strictly from recorded activity." />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((a) => (
              <div
                key={a.label}
                className={cn(
                  'rounded-[12px] border p-3 flex items-start gap-2.5',
                  a.unlocked
                    ? 'border-accent-mint/30 bg-accent-mint-soft/20'
                    : 'border-border-subtle bg-void/40 opacity-60',
                )}
              >
                {a.unlocked ? (
                  <ShieldCheck className="h-4 w-4 text-accent-mint shrink-0 mt-0.5" />
                ) : (
                  <Award className="h-4 w-4 text-text-tertiary shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-primary">{a.label}</p>
                  <p className="text-[11px] text-text-secondary mt-0.5">{a.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="default" padding="md">
          <CardHeader title="Recent Learning History" subtitle="Latest quests, levels, and contributions." />
          <ul className="divide-y divide-border-subtle">
            {state.activityLog.slice(0, 5).map((item) => (
              <li key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-text-primary truncate">{item.title}</p>
                  <p className="text-[11px] text-text-tertiary truncate">{item.detail}</p>
                </div>
                <span className="font-mono text-[10px] text-text-tertiary shrink-0">
                  {formatRelativeTime(item.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </motion.div>
  )
}
