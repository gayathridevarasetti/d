import { motion } from 'framer-motion'
import { ArrowLeft, Check, Lock, Play, Sparkles, Star, Trophy } from 'lucide-react'
import { Badge, Button, Card, ProgressBar } from '@/components/ui'
import { makeLevelKey } from '@/config/constants'
import { cn } from '@/lib/utils'
import type { ArenaLevel, ArenaSubject, ArenaTopic, LevelProgressEntry } from '@/types/app'

export interface LevelMapViewProps {
  subject: ArenaSubject
  topic: ArenaTopic
  levelProgress: Record<string, LevelProgressEntry>
  onBack: () => void
  onSelectLevel: (level: ArenaLevel) => void
}

const NODE_STEP_Y = 128
const TOP_PADDING = 92
const MAP_WIDTH = 560

/** Computes winding S-curve X positions inside a 560-unit virtual SVG canvas. */
function getNodePoint(index: number): { x: number; y: number } {
  const wave = [280, 148, 280, 412]
  return {
    x: wave[index % wave.length],
    y: TOP_PADDING + index * NODE_STEP_Y,
  }
}

/** Builds a smooth cubic Bezier curve between consecutive nodes. */
function buildCurveSegment(p1: { x: number; y: number }, p2: { x: number; y: number }): string {
  const midY = (p1.y + p2.y) / 2
  return `M ${p1.x} ${p1.y} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y}`
}

export function LevelMapView({
  subject,
  topic,
  levelProgress,
  onBack,
  onSelectLevel,
}: LevelMapViewProps) {
  const levels = topic.levels
  const totalHeight = TOP_PADDING * 2 + Math.max(0, levels.length - 1) * NODE_STEP_Y + 40

  const completedCount = levels.filter(
    (lvl) => levelProgress[makeLevelKey(subject.id, topic.id, lvl.id)]?.completed,
  ).length

  const totalStars = levels.reduce(
    (sum, lvl) => sum + (levelProgress[makeLevelKey(subject.id, topic.id, lvl.id)]?.stars ?? 0),
    0,
  )

  // First uncompleted level is the single CURRENT UNLOCKED node.
  const currentUnlockedIndex = levels.findIndex(
    (lvl) => !levelProgress[makeLevelKey(subject.id, topic.id, lvl.id)]?.completed,
  )

  const percent = levels.length > 0 ? Math.round((completedCount / levels.length) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-5">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              onClick={onBack}
            >
              {subject.name} Worlds
            </Button>
            <Badge tone={topic.tone} dot size="sm">
              Level Map
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-text-primary">
            {topic.name}
          </h1>
          <p className="text-sm text-text-secondary max-w-xl">{topic.tagline}</p>
        </div>

        <Card variant="inset" padding="sm" className="w-full sm:w-64 shrink-0 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-text-secondary font-medium">
              {completedCount} / {levels.length} cleared
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-accent-amber">
              <Star className="h-3.5 w-3.5 fill-accent-amber" />
              {totalStars} / {levels.length * 3}
            </span>
          </div>
          <ProgressBar value={percent} tone={percent === 100 ? 'mint' : 'primary'} size="sm" />
        </Card>
      </div>

      {/* Legend pills */}
      <div className="flex flex-wrap items-center gap-2.5 text-xs text-text-secondary">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-mint/30 bg-accent-mint-soft px-2.5 py-1 text-accent-mint">
          <Check className="h-3 w-3" /> Completed
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-primary/40 bg-accent-primary-soft px-2.5 py-1 text-[#c4bcff]">
          <Play className="h-3 w-3 fill-current" /> Current Unlocked
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-surface-overlay px-2.5 py-1 text-text-tertiary">
          <Lock className="h-3 w-3" /> Locked (clear previous)
        </span>
      </div>

      {/* Winding S-curve Progression Map */}
      <div className="relative mx-auto w-full max-w-[760px] overflow-hidden rounded-[24px] border border-border-default bg-gradient-to-b from-[#0C1223] via-[#0A0F1D] to-[#0D1325] surface-grid-bg shadow-[var(--shadow-elevated)]">
        {/* Ambient themed backdrop glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/4 h-72 w-72 rounded-full bg-accent-primary/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[35%] -right-16 h-64 w-64 rounded-full bg-accent-secondary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-16 left-10 h-64 w-64 rounded-full bg-accent-mint/8 blur-3xl"
        />

        {/* Scrollable virtual canvas scaling fluidly across mobile & desktop */}
        <div className="relative mx-auto w-full max-w-[560px]" style={{ height: totalHeight }}>
          {/* Curved SVG path layer */}
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${totalHeight}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="completedPathGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#34D399" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#F5B74C" stopOpacity="0.92" />
              </linearGradient>
              <linearGradient id="activePathGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#34D399" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#7C6CF6" stopOpacity="0.95" />
              </linearGradient>
            </defs>

            {/* Subtle background track glow */}
            {levels.slice(0, -1).map((_, idx) => {
              const p1 = getNodePoint(idx)
              const p2 = getNodePoint(idx + 1)
              const d = buildCurveSegment(p1, p2)
              const isFromCompleted =
                Boolean(levelProgress[makeLevelKey(subject.id, topic.id, levels[idx].id)]?.completed)
              const isToCompleted =
                Boolean(
                  levelProgress[makeLevelKey(subject.id, topic.id, levels[idx + 1].id)]?.completed,
                )
              const isToCurrent = idx + 1 === currentUnlockedIndex

              return (
                <g key={`seg-${idx}`}>
                  {/* Base wide road */}
                  <path
                    d={d}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.08)"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  {/* Center dashed or glowing stroke */}
                  {isFromCompleted && isToCompleted ? (
                    <path
                      d={d}
                      fill="none"
                      stroke="url(#completedPathGrad)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  ) : isFromCompleted && isToCurrent ? (
                    <path
                      d={d}
                      fill="none"
                      stroke="url(#activePathGrad)"
                      strokeWidth="4.5"
                      strokeDasharray="10 8"
                      strokeLinecap="round"
                    />
                  ) : (
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(148, 163, 184, 0.24)"
                      strokeWidth="3"
                      strokeDasharray="7 9"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              )
            })}
          </svg>

          {/* Subtle decorative milestone medallions */}
          {levels.length >= 6 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-6 hidden sm:flex items-center gap-1.5 rounded-full border border-accent-secondary/20 bg-surface/75 px-3 py-1 text-[11px] font-mono text-accent-secondary/80"
              style={{ top: TOP_PADDING + NODE_STEP_Y * 4.4 }}
            >
              <Sparkles className="h-3 w-3" /> Midpoint Checkpoint
            </div>
          )}

          {/* Finish crown indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full border border-accent-amber/25 bg-accent-amber-soft/80 px-3 py-1 text-[11px] font-mono text-accent-amber"
            style={{ top: totalHeight - 52 }}
          >
            <Trophy className="h-3.5 w-3.5" /> Topic Mastery
          </div>

          {/* Floating Level Nodes */}
          {levels.map((level, idx) => {
            const point = getNodePoint(idx)
            const leftPercent = (point.x / MAP_WIDTH) * 100
            const progress = levelProgress[makeLevelKey(subject.id, topic.id, level.id)]
            const isCompleted = Boolean(progress?.completed)
            const isCurrentUnlocked = !isCompleted && idx === currentUnlockedIndex
            const isLocked = !isCompleted && !isCurrentUnlocked

            // Place node caption card neatly toward the open side of the S-curve
            const labelOnRight = point.x <= 280
            const labelAlignmentClass = labelOnRight
              ? 'left-[calc(100%+12px)] text-left items-start'
              : 'right-[calc(100%+12px)] text-right items-end'

            return (
              <motion.div
                key={level.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: Math.min(idx * 0.04, 0.35), duration: 0.28 }}
                style={{
                  left: `${leftPercent}%`,
                  top: `${point.y}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              >
                <div className="relative flex flex-col items-center">
                  {/* Floating PLAY badge on current unlocked node */}
                  {isCurrentUnlocked && (
                    <motion.span
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="mb-2 inline-flex items-center gap-1 rounded-full border border-accent-primary/60 bg-accent-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white shadow-[0_6px_18px_-4px_rgba(124,108,246,0.9)]"
                    >
                      <Play className="h-2.5 w-2.5 fill-current" /> Play
                    </motion.span>
                  )}

                  {/* Pulsing halo behind current unlocked node */}
                  <div className="relative flex items-center justify-center">
                    {isCurrentUnlocked && (
                      <motion.span
                        animate={{ scale: [1, 1.38, 1], opacity: [0.55, 0, 0.55] }}
                        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent-primary"
                        aria-hidden="true"
                      />
                    )}

                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => onSelectLevel(level)}
                      aria-label={
                        isLocked
                          ? `Level ${level.number}: ${level.title} (Locked)`
                          : isCompleted
                            ? `Level ${level.number}: ${level.title} (Completed, ${progress.stars} stars)`
                            : `Level ${level.number}: ${level.title} (Play now)`
                      }
                      className={cn(
                        'relative flex items-center justify-center rounded-full border-2 font-display font-bold transition-all duration-200 select-none',
                        isCompleted &&
                          'h-16 w-16 border-accent-amber/80 bg-gradient-to-br from-accent-mint/28 via-surface-elevated to-accent-amber/22 text-text-primary shadow-[0_0_26px_-6px_rgba(52,211,153,0.65),0_0_0_4px_rgba(245,183,76,0.12)] hover:scale-105 cursor-pointer',
                        isCurrentUnlocked &&
                          'h-[72px] w-[72px] border-accent-secondary bg-gradient-to-br from-accent-primary via-[#6956f5] to-[#4f46e5] text-white shadow-[0_0_32px_-4px_rgba(124,108,246,0.85),0_0_0_5px_rgba(34,211,238,0.16)] hover:scale-105 cursor-pointer',
                        isLocked &&
                          'h-14 w-14 border-border-default bg-surface/90 text-text-tertiary opacity-70 cursor-not-allowed',
                      )}
                    >
                      {isLocked ? (
                        <Lock className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <span className="flex flex-col items-center leading-none">
                          <span className={cn(isCurrentUnlocked ? 'text-xl' : 'text-lg')}>
                            {level.number}
                          </span>
                          {isCompleted && (
                            <Check className="mt-0.5 h-3 w-3 text-accent-mint" aria-hidden="true" />
                          )}
                        </span>
                      )}
                    </button>

                    {/* Side title tag (hidden on super-narrow screens if overlapping, smartly sized on mobile) */}
                    <div
                      className={cn(
                        'pointer-events-none hidden sm:flex absolute top-1/2 -translate-y-1/2 flex-col w-40',
                        labelAlignmentClass,
                      )}
                    >
                      <span
                        className={cn(
                          'text-xs font-semibold leading-snug',
                          isLocked ? 'text-text-tertiary' : 'text-text-primary',
                        )}
                      >
                        {level.title}
                      </span>
                      <span className="font-mono text-[10px] text-text-tertiary mt-0.5">
                        +{level.xpReward} XP · {level.estimatedMinutes} min
                      </span>
                    </div>
                  </div>

                  {/* Earned stars under completed node */}
                  {isCompleted && (
                    <div
                      className="mt-2 flex items-center gap-0.5 rounded-full border border-accent-amber/25 bg-void/80 px-2 py-0.5"
                      aria-label={`${progress.stars} out of 3 stars`}
                    >
                      {[1, 2, 3].map((starNum) => (
                        <Star
                          key={starNum}
                          className={cn(
                            'h-3 w-3',
                            starNum <= progress.stars
                              ? 'text-accent-amber fill-accent-amber'
                              : 'text-text-disabled',
                          )}
                        />
                      ))}
                    </div>
                  )}

                  {/* Compact mobile label directly below node */}
                  <span
                    className={cn(
                      'sm:hidden mt-1.5 max-w-[128px] truncate text-center text-[11px] font-medium',
                      isLocked ? 'text-text-tertiary' : 'text-text-secondary',
                    )}
                  >
                    {level.title}
                  </span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
