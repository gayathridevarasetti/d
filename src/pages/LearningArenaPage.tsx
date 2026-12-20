import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Binary,
  Box,
  Braces,
  Brain,
  Check,
  Clock,
  Code2,
  Coffee,
  Cpu,
  Database,
  GitFork,
  Globe,
  HardDrive,
  Hash,
  Layers,
  LayoutGrid,
  Link2,
  ListOrdered,
  Lock,
  Microchip,
  Network,
  Plus,
  Puzzle,
  Repeat,
  Search,
  ShieldCheck,
  Sigma,
  Sparkles,
  Star,
  Table2,
  Timer,
  TrendingUp,
  Type,
  Zap,
  ArrowLeftRight,
} from 'lucide-react'
import { ARENA_SUBJECTS, getSubjectById, getTopicById } from '@/data/arenaData'
import { makeLevelKey } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import {
  Badge,
  Button,
  Card,
  PageHeader,
  ProgressBar,
  useToast,
} from '@/components/ui'
import { LevelMapView } from '@/components/arena/LevelMapView'
import { LevelModuleView } from '@/components/arena/LevelModuleView'
import type { AccentTone } from '@/types/navigation'
import type { LucideIcon } from 'lucide-react'

const ICON_MAP: Record<string, LucideIcon> = {
  Activity,
  ArrowLeftRight,
  Binary,
  Box,
  Braces,
  Brain,
  Clock,
  Code2,
  Coffee,
  Cpu,
  Database,
  GitFork,
  Globe,
  HardDrive,
  Hash,
  Layers,
  LayoutGrid,
  Link2,
  ListOrdered,
  Lock,
  Microchip,
  Network,
  Puzzle,
  Repeat,
  Search,
  ShieldCheck,
  Sigma,
  Sparkles,
  Table2,
  Timer,
  TrendingUp,
  Type,
  Zap,
}

const TONE_SURFACE: Record<AccentTone, string> = {
  primary: 'from-accent-primary/18 via-surface to-surface border-accent-primary/28',
  secondary: 'from-accent-secondary/16 via-surface to-surface border-accent-secondary/28',
  mint: 'from-accent-mint/15 via-surface to-surface border-accent-mint/26',
  amber: 'from-accent-amber/15 via-surface to-surface border-accent-amber/26',
  coral: 'from-accent-coral/15 via-surface to-surface border-accent-coral/26',
  neutral: 'from-surface-overlay/50 via-surface to-surface border-border-default',
}

const TONE_ICON: Record<AccentTone, string> = {
  primary: 'bg-accent-primary-soft text-accent-primary border-accent-primary/30',
  secondary: 'bg-accent-secondary-soft text-accent-secondary border-accent-secondary/30',
  mint: 'bg-accent-mint-soft text-accent-mint border-accent-mint/30',
  amber: 'bg-accent-amber-soft text-accent-amber border-accent-amber/30',
  coral: 'bg-accent-coral-soft text-accent-coral border-accent-coral/30',
  neutral: 'bg-surface-overlay text-text-secondary border-border-default',
}

export function LearningArenaPage() {
  const { subjectId, topicId, levelId } = useParams()
  const navigate = useNavigate()
  const { state, toggleSelectedSubject } = useAppState()
  const { showToast } = useToast()
  const [showAllSubjects, setShowAllSubjects] = useState(false)

  // Level 3b: Active interactive level module
  if (subjectId && topicId && levelId) {
    const subject = getSubjectById(subjectId)
    const topic = getTopicById(subjectId, topicId)
    const levelIndex = topic?.levels.findIndex((lvl) => lvl.id === levelId) ?? -1
    const level = levelIndex >= 0 ? topic?.levels[levelIndex] : undefined

    if (subject && topic && level) {
      const nextLevel = topic.levels[levelIndex + 1]
      return (
        <LevelModuleView
          subject={subject}
          topic={topic}
          level={level}
          nextLevel={nextLevel}
          onBackToMap={() => navigate(`/arena/${subject.id}/${topic.id}`)}
          onGoToNextLevel={
            nextLevel
              ? () => navigate(`/arena/${subject.id}/${topic.id}/${nextLevel.id}`)
              : undefined
          }
        />
      )
    }
  }

  // Level 3: Winding S-curve progressive level map
  if (subjectId && topicId) {
    const subject = getSubjectById(subjectId)
    const topic = getTopicById(subjectId, topicId)

    if (subject && topic) {
      return (
        <LevelMapView
          subject={subject}
          topic={topic}
          levelProgress={state.levelProgress}
          onBack={() => navigate(`/arena/${subject.id}`)}
          onSelectLevel={(level) => navigate(`/arena/${subject.id}/${topic.id}/${level.id}`)}
        />
      )
    }
  }

  // Level 2: Topic Selection (Learning Worlds)
  if (subjectId) {
    const subject = getSubjectById(subjectId)
    if (subject) {
      const totalLevels = subject.topics.reduce((sum, t) => sum + t.levels.length, 0)
      const clearedLevels = subject.topics.reduce(
        (sum, t) =>
          sum +
          t.levels.filter(
            (lvl) => state.levelProgress[makeLevelKey(subject.id, t.id, lvl.id)]?.completed,
          ).length,
        0,
      )
      const overallPct = totalLevels > 0 ? Math.round((clearedLevels / totalLevels) * 100) : 0

      return (
        <motion.div
          key={subject.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-6 pb-8"
        >
          <PageHeader
            eyebrow={
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
                  onClick={() => navigate('/arena')}
                >
                  All Subjects
                </Button>
                <Badge tone={subject.tone} dot size="sm">
                  Level 2 · Topic Worlds
                </Badge>
              </>
            }
            title={subject.name}
            description={subject.description}
            actions={
              <div className="w-full sm:w-56">
                <ProgressBar
                  label={`${clearedLevels} / ${totalLevels} levels cleared`}
                  value={overallPct}
                  tone={subject.tone}
                  showPercent
                  size="sm"
                />
              </div>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {subject.topics.map((topic, idx) => {
              const Icon = ICON_MAP[topic.iconName] ?? Sparkles
              const completed = topic.levels.filter(
                (lvl) => state.levelProgress[makeLevelKey(subject.id, topic.id, lvl.id)]?.completed,
              ).length
              const stars = topic.levels.reduce(
                (sum, lvl) =>
                  sum + (state.levelProgress[makeLevelKey(subject.id, topic.id, lvl.id)]?.stars ?? 0),
                0,
              )
              const pct =
                topic.levels.length > 0 ? Math.round((completed / topic.levels.length) * 100) : 0
              const statusLabel =
                completed === topic.levels.length && topic.levels.length > 0
                  ? 'Mastered'
                  : completed > 0
                    ? 'In Progress'
                    : 'Not Started'

              return (
                <motion.button
                  key={topic.id}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.25) }}
                  onClick={() => navigate(`/arena/${subject.id}/${topic.id}`)}
                  className={`group flex flex-col text-left rounded-[18px] border bg-gradient-to-br p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] cursor-pointer ${TONE_SURFACE[topic.tone]}`}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-[13px] border ${TONE_ICON[topic.tone]}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <Badge
                      tone={statusLabel === 'Mastered' ? 'mint' : statusLabel === 'In Progress' ? topic.tone : 'neutral'}
                      size="sm"
                    >
                      {statusLabel}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-semibold text-text-primary group-hover:text-white transition-colors">
                        {topic.name}
                      </h2>
                      <ArrowRight className="h-4 w-4 text-text-tertiary transition-transform group-hover:translate-x-1 group-hover:text-text-primary shrink-0" />
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">{topic.tagline}</p>
                  </div>

                  <div className="mt-5 space-y-2.5 pt-3 border-t border-border-subtle/80">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-text-secondary">
                        {completed} / {topic.levels.length} levels
                      </span>
                      <span className="inline-flex items-center gap-1 text-accent-amber">
                        <Star className="h-3 w-3 fill-accent-amber" />
                        {stars}
                      </span>
                    </div>
                    <ProgressBar value={pct} tone={pct === 100 ? 'mint' : topic.tone} size="sm" />
                  </div>
                </motion.button>
              )
            })}
          </div>
        </motion.div>
      )
    }
  }

  // Level 1: Subject Selection
  const prioritizedSubjects = ARENA_SUBJECTS.filter((s) =>
    state.profile.selectedSubjects.includes(s.id),
  )
  const additionalSubjects = ARENA_SUBJECTS.filter(
    (s) => !state.profile.selectedSubjects.includes(s.id),
  )

  const renderSubjectCard = (subject: (typeof ARENA_SUBJECTS)[number], isSelected: boolean) => {
    const Icon = ICON_MAP[subject.iconName] ?? Sparkles
    const totalLevels = subject.topics.reduce((sum, t) => sum + t.levels.length, 0)
    const clearedLevels = subject.topics.reduce(
      (sum, t) =>
        sum +
        t.levels.filter(
          (lvl) => state.levelProgress[makeLevelKey(subject.id, t.id, lvl.id)]?.completed,
        ).length,
      0,
    )
    const completedTopics = subject.topics.filter((t) =>
      t.levels.every(
        (lvl) => state.levelProgress[makeLevelKey(subject.id, t.id, lvl.id)]?.completed,
      ),
    ).length
    const progressPct = totalLevels > 0 ? Math.round((clearedLevels / totalLevels) * 100) : 0

    return (
      <Card
        key={subject.id}
        variant="default"
        padding="none"
        className={`group flex flex-col overflow-hidden bg-gradient-to-br transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] ${TONE_SURFACE[subject.tone]}`}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate(`/arena/${subject.id}`)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              navigate(`/arena/${subject.id}`)
            }
          }}
          className="flex flex-1 flex-col p-5 cursor-pointer"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <span
              className={`inline-flex h-12 w-12 items-center justify-center rounded-[14px] border ${TONE_ICON[subject.tone]}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <Badge tone={isSelected ? subject.tone : 'neutral'} size="sm">
              {isSelected ? `${progressPct}%` : 'Explore'}
            </Badge>
          </div>

          <h2 className="text-lg font-bold text-text-primary flex items-center justify-between gap-2">
            <span>{subject.name}</span>
            <ArrowRight className="h-4 w-4 text-text-tertiary transition-transform group-hover:translate-x-1 group-hover:text-text-primary" />
          </h2>
          <p className="mt-1 text-xs text-text-secondary leading-relaxed flex-1">
            {subject.description}
          </p>

          <div className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-text-tertiary">
              <span>
                {completedTopics}/{subject.topics.length} topics mastered
              </span>
              <span>
                {clearedLevels}/{totalLevels} levels
              </span>
            </div>
            <ProgressBar value={progressPct} tone={subject.tone} size="sm" />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border-subtle/75 bg-void/35 px-4 py-2.5">
          <span className="text-[11px] text-text-tertiary font-mono">
            {subject.topics.length} Learning Worlds
          </span>
          <button
            type="button"
            onClick={() => {
              toggleSelectedSubject(subject.id)
              showToast({
                tone: 'info',
                title: isSelected
                  ? `Removed ${subject.shortName} from priority list`
                  : `Added ${subject.shortName} to your subjects`,
                description: 'You can always change subjects in Learning Arena or Profile.',
                durationMs: 2400,
              })
            }}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-text-secondary hover:bg-surface-overlay hover:text-text-primary transition-colors cursor-pointer"
          >
            {isSelected ? (
              <>
                <Check className="h-3 w-3 text-accent-mint" /> Priority
              </>
            ) : (
              <>
                <Plus className="h-3 w-3" /> Add Subject
              </>
            )}
          </button>
        </div>
      </Card>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-7 pb-8"
    >
      <PageHeader
        eyebrow={
          <>
            <Badge tone="secondary" dot size="sm">
              Level 1 · Subject Selection
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              {prioritizedSubjects.length} selected
            </Badge>
          </>
        }
        title="Learning Arena"
        description="Choose a subject world to explore interactive topics and climb winding level maps. Try DSA → Arrays for the full 10-level progression path."
        actions={
          <Button
            variant="primary"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={() => navigate('/arena/dsa/arrays')}
          >
            Jump to Arrays Map
          </Button>
        }
      />

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-text-primary">Your Selected Subjects</h2>
          <span className="text-xs text-text-tertiary">Prioritised from onboarding preferences</span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {prioritizedSubjects.map((subject) => renderSubjectCard(subject, true))}
        </div>
      </section>

      {additionalSubjects.length > 0 && (
        <section className="space-y-4 pt-2 border-t border-border-subtle">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                Explore Additional Subjects
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Browse extra engineering tracks or add them to your personalised priority list.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowAllSubjects((prev) => !prev)}
            >
              {showAllSubjects ? 'Hide Additional' : `Show ${additionalSubjects.length} More`}
            </Button>
          </div>

          {showAllSubjects && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {additionalSubjects.map((subject) => renderSubjectCard(subject, false))}
            </div>
          )}
        </section>
      )}
    </motion.div>
  )
}
