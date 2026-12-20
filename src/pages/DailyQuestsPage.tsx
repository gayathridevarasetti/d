import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  HelpCircle,
  Lock,
  MessageSquarePlus,
  Orbit,
  Sparkles,
  ThumbsUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  DAILY_QUESTS,
  REVISION_CONCEPTS,
  WEEKLY_QUESTS,
  computeQuestProgress,
  formatResetWindow,
  getDailyMysteryQuest,
  getSecondsUntilNextDay,
  getSecondsUntilNextWeek,
  isQuestClaimed,
} from '@/data/questsData'
import { xpToLevel } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import {
  Badge,
  Button,
  Card,
  Modal,
  PageHeader,
  ProgressBar,
  ProgressRing,
  StreakIndicator,
  XpIndicator,
  useToast,
} from '@/components/ui'
import { cn, formatNumber } from '@/lib/utils'
import type { AccentTone } from '@/types/navigation'
import type { QuestDefinition } from '@/types/app'

const ICON_MAP: Record<string, LucideIcon> = {
  Award,
  BookOpen,
  Brain,
  Flame,
  HelpCircle,
  MessageSquarePlus,
  Orbit,
  Sparkles,
  ThumbsUp,
  Trophy,
  Users,
  Zap,
}

const TONE_ICON_STYLES: Record<AccentTone, string> = {
  primary: 'bg-accent-primary-soft text-accent-primary border-accent-primary/30',
  secondary: 'bg-accent-secondary-soft text-accent-secondary border-accent-secondary/30',
  mint: 'bg-accent-mint-soft text-accent-mint border-accent-mint/30',
  amber: 'bg-accent-amber-soft text-accent-amber border-accent-amber/30',
  coral: 'bg-accent-coral-soft text-accent-coral border-accent-coral/30',
  neutral: 'bg-surface-overlay text-text-secondary border-border-default',
}

export function DailyQuestsPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { state, claimQuestReward, revealMysteryQuest, markConceptRevised } = useAppState()

  const [nowTick, setNowTick] = useState(() => Date.now())
  const [revisionOpen, setRevisionOpen] = useState(false)
  const [revealedCards, setRevealedCards] = useState<string[]>([])

  // Update reset countdown strings gently every minute
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 60000)
    return () => window.clearInterval(id)
  }, [])

  const now = useMemo(() => new Date(nowTick), [nowTick])
  const dailyResetLabel = formatResetWindow(getSecondsUntilNextDay(now))
  const weeklyResetLabel = formatResetWindow(getSecondsUntilNextWeek(now))

  const levelInfo = xpToLevel(state.lifetimeXp)
  const mysteryQuest = useMemo(
    () => getDailyMysteryQuest(state.questState.dailyDateKey),
    [state.questState.dailyDateKey],
  )

  const dailySummary = useMemo(() => {
    const items = DAILY_QUESTS.map((quest) => {
      const progress = computeQuestProgress(quest, state.questState, state.streakDays)
      const claimed = isQuestClaimed(quest, state.questState)
      const complete = progress >= quest.target
      return { quest, progress, claimed, complete }
    })
    return {
      items,
      completedCount: items.filter((i) => i.complete).length,
      claimedCount: items.filter((i) => i.claimed).length,
      claimableXp: items
        .filter((i) => i.complete && !i.claimed)
        .reduce((sum, i) => sum + i.quest.xpReward, 0),
    }
  }, [state.questState, state.streakDays])

  const weeklySummary = useMemo(() => {
    const items = WEEKLY_QUESTS.map((quest) => {
      const progress = computeQuestProgress(quest, state.questState, state.streakDays)
      const claimed = isQuestClaimed(quest, state.questState)
      const complete = progress >= quest.target
      return { quest, progress, claimed, complete }
    })
    return {
      items,
      completedCount: items.filter((i) => i.complete).length,
      claimedCount: items.filter((i) => i.claimed).length,
      claimableXp: items
        .filter((i) => i.complete && !i.claimed)
        .reduce((sum, i) => sum + i.quest.xpReward, 0),
    }
  }, [state.questState, state.streakDays])

  const mysteryProgress = computeQuestProgress(mysteryQuest, state.questState, state.streakDays)
  const mysteryComplete = mysteryProgress >= mysteryQuest.target
  const mysteryClaimed = state.questState.mysteryClaimed
  const mysteryRevealed = state.questState.mysteryRevealed

  const totalClaimableXp =
    dailySummary.claimableXp +
    weeklySummary.claimableXp +
    (mysteryRevealed && mysteryComplete && !mysteryClaimed ? mysteryQuest.xpReward : 0)

  const revisedCount = state.questState.dailyCounters.revisedConceptIds.length

  const handleClaim = (quest: QuestDefinition) => {
    const res = claimQuestReward(quest.id)
    if (res.ok) {
      showToast({
        tone: 'xp',
        title: `Quest reward claimed (+${res.xpAwarded} XP)`,
        description: `${quest.title} added to your XP balance and lifetime total.`,
      })
    } else {
      showToast({
        tone: 'warning',
        title: 'Cannot claim yet',
        description: res.reason ?? 'Complete the required activity first.',
      })
    }
  }

  const handleQuestAction = (quest: QuestDefinition) => {
    if (quest.opensRevision) {
      setRevisionOpen(true)
      return
    }
    if (quest.ctaPath) {
      navigate(quest.ctaPath)
    }
  }

  const handleRevealMystery = () => {
    revealMysteryQuest()
    showToast({
      tone: 'info',
      title: 'Mystery Quest uncovered!',
      description: 'Complete the revealed objective today to earn bonus XP.',
    })
  }

  const handleToggleRevealCard = (cardId: string) => {
    setRevealedCards((prev) => (prev.includes(cardId) ? prev : [...prev, cardId]))
  }

  const handleMarkCardReviewed = (cardId: string) => {
    const already = state.questState.dailyCounters.revisedConceptIds.includes(cardId)
    markConceptRevised(cardId)
    if (!already) {
      const nextCount = revisedCount + 1
      showToast({
        tone: nextCount >= 5 ? 'success' : 'info',
        title:
          nextCount >= 5
            ? 'All 5 concepts revised!'
            : `Concept reviewed (${nextCount}/5)`,
        description:
          nextCount >= 5
            ? 'Claim your Revise Five Core Concepts reward on the Daily Quests board.'
            : 'Keep flipping cards to finish today’s revision quest.',
        durationMs: 2400,
      })
    }
  }

  const renderQuestCard = (item: {
    quest: QuestDefinition
    progress: number
    claimed: boolean
    complete: boolean
  }) => {
    const { quest, progress, claimed, complete } = item
    const Icon = ICON_MAP[quest.iconName] ?? Sparkles
    const pct = quest.target > 0 ? Math.round((progress / quest.target) * 100) : 0

    return (
      <Card
        key={quest.id}
        variant={complete && !claimed ? 'accent' : 'default'}
        padding="md"
        className={cn(
          'flex flex-col justify-between gap-4 transition-all duration-200',
          claimed && 'opacity-80 border-accent-mint/25 bg-surface/80',
          complete && !claimed && 'border-accent-mint/45 shadow-[0_0_24px_-10px_rgba(52,211,153,0.4)]',
        )}
      >
        <div className="space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <span
              className={cn(
                'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border',
                claimed
                  ? 'border-accent-mint/30 bg-accent-mint-soft text-accent-mint'
                  : TONE_ICON_STYLES[quest.tone],
              )}
            >
              {claimed ? <Check className="h-4.5 w-4.5" /> : <Icon className="h-4.5 w-4.5" />}
            </span>

            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <Badge
                tone={claimed ? 'mint' : complete ? 'amber' : 'neutral'}
                size="sm"
                dot={complete && !claimed}
              >
                {claimed ? 'Claimed' : complete ? 'Ready to claim' : 'In progress'}
              </Badge>
              <Badge tone="primary" size="sm" icon={<Zap className="h-3 w-3" />}>
                +{quest.xpReward} XP
              </Badge>
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-[15px] font-semibold text-text-primary leading-snug">
              {quest.title}
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">{quest.description}</p>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <ProgressBar
            label={`Progress (${progress}/${quest.target})`}
            value={pct}
            tone={claimed || complete ? 'mint' : quest.tone}
            showPercent
            size="sm"
          />

          <div className="flex items-center justify-between gap-2">
            {claimed ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-mint">
                <CheckCircle2 className="h-3.5 w-3.5" /> Reward added to balance
              </span>
            ) : complete ? (
              <Button
                variant="primary"
                size="sm"
                fullWidth
                leftIcon={<Zap className="h-3.5 w-3.5" />}
                onClick={() => handleClaim(quest)}
              >
                Claim +{quest.xpReward} XP
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => handleQuestAction(quest)}
              >
                {quest.ctaLabel}
              </Button>
            )}
          </div>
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
            <Badge tone="amber" dot size="sm">
              Daily &amp; Weekly Board
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              Resets {dailyResetLabel}
            </Badge>
          </>
        }
        title="Daily Quests"
        description="Every quest tracks your real Learning Arena, Community, and concept revision activity. Claim bonus XP as goals complete — lifetime XP is never reset."
        actions={
          <>
            <XpIndicator xp={state.xp} level={levelInfo.level} />
            <StreakIndicator days={state.streakDays} />
          </>
        }
      />

      {/* Compact Overview Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card variant="default" padding="md" className="flex items-center gap-4">
          <ProgressRing
            value={Math.round((dailySummary.completedCount / DAILY_QUESTS.length) * 100)}
            size={64}
            strokeWidth={6}
            tone="primary"
            label={`${dailySummary.completedCount}/${DAILY_QUESTS.length}`}
          />
          <div className="min-w-0">
            <p className="text-xs text-text-tertiary font-medium">Daily Challenges</p>
            <p className="text-sm font-semibold text-text-primary mt-0.5">
              {dailySummary.claimedCount} of {DAILY_QUESTS.length} claimed
            </p>
            <p className="font-mono text-[10px] text-text-tertiary mt-0.5 inline-flex items-center gap-1">
              <Clock className="h-3 w-3" /> Resets in {dailyResetLabel}
            </p>
          </div>
        </Card>

        <Card variant="default" padding="md" className="flex items-center gap-4">
          <ProgressRing
            value={Math.round((weeklySummary.completedCount / WEEKLY_QUESTS.length) * 100)}
            size={64}
            strokeWidth={6}
            tone="secondary"
            label={`${weeklySummary.completedCount}/${WEEKLY_QUESTS.length}`}
          />
          <div className="min-w-0">
            <p className="text-xs text-text-tertiary font-medium">Weekly Challenges</p>
            <p className="text-sm font-semibold text-text-primary mt-0.5">
              {weeklySummary.claimedCount} of {WEEKLY_QUESTS.length} claimed
            </p>
            <p className="font-mono text-[10px] text-text-tertiary mt-0.5 inline-flex items-center gap-1">
              <Clock className="h-3 w-3" /> Resets in {weeklyResetLabel}
            </p>
          </div>
        </Card>

        <Card variant="default" padding="md" className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs text-text-tertiary font-medium">Ready to Claim</p>
            <p className="font-display text-2xl font-bold text-text-primary font-tabular">
              +{formatNumber(totalClaimableXp)} <span className="text-sm text-accent-primary">XP</span>
            </p>
            <p className="text-[11px] text-text-secondary">
              {totalClaimableXp > 0
                ? 'Tap Claim on finished quests below.'
                : 'Complete any challenge to unlock rewards.'}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-accent-amber/30 bg-accent-amber-soft text-accent-amber">
            <Trophy className="h-5 w-5" />
          </span>
        </Card>
      </div>

      {/* 1. DAILY MYSTERY QUEST */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-text-primary inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent-amber" />
            Daily Mystery Quest
          </h2>
          <span className="font-mono text-[11px] text-text-tertiary">
            Rotates daily · {state.questState.dailyDateKey}
          </span>
        </div>

        <Card
          variant="default"
          padding="none"
          className="relative overflow-hidden border-accent-amber/35 bg-gradient-to-br from-[#1C1629] via-surface to-[#11192D] surface-grid-bg shadow-[0_0_36px_-14px_rgba(245,183,76,0.3)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-accent-amber/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-8 h-48 w-48 rounded-full bg-accent-primary/14 blur-3xl"
          />

          <div className="relative z-10 p-6 sm:p-7">
            <AnimatePresence mode="wait">
              {!mysteryRevealed ? (
                <motion.div
                  key="mystery-sealed"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-4">
                    <div className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-accent-amber/40 bg-accent-amber-soft text-accent-amber shadow-[0_0_24px_-6px_rgba(245,183,76,0.45)]">
                      <Lock className="h-6 w-6" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="amber" size="sm" dot>
                          Sealed Challenge
                        </Badge>
                        <Badge tone="primary" size="sm" icon={<Zap className="h-3 w-3" />}>
                          +{mysteryQuest.xpReward} Bonus XP
                        </Badge>
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold text-text-primary">
                        Today’s Hidden Objective Awaits
                      </h3>
                      <p className="text-sm text-text-secondary max-w-xl leading-relaxed">
                        {mysteryQuest.clue ?? 'Uncover today’s special bonus challenge when you are ready.'}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    className="shrink-0"
                    leftIcon={<Eye className="h-4 w-4" />}
                    onClick={handleRevealMystery}
                  >
                    Reveal Mystery Quest
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="mystery-revealed"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26 }}
                  className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center"
                >
                  <div className="lg:col-span-8 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={mysteryClaimed ? 'mint' : mysteryComplete ? 'amber' : 'primary'}
                        size="sm"
                        dot={!mysteryClaimed}
                      >
                        {mysteryClaimed
                          ? 'Bonus Claimed'
                          : mysteryComplete
                            ? 'Ready to Claim'
                            : 'Uncovered · Active'}
                      </Badge>
                      <Badge tone="amber" size="sm" icon={<Zap className="h-3 w-3" />}>
                        +{mysteryQuest.xpReward} Bonus XP
                      </Badge>
                    </div>
                    <h3 className="text-xl font-bold text-text-primary">{mysteryQuest.title}</h3>
                    <p className="text-sm text-text-secondary leading-relaxed max-w-2xl">
                      {mysteryQuest.description}
                    </p>
                    <ProgressBar
                      label={`Objective progress (${mysteryProgress}/${mysteryQuest.target})`}
                      value={Math.round((mysteryProgress / mysteryQuest.target) * 100)}
                      tone={mysteryClaimed || mysteryComplete ? 'mint' : 'amber'}
                      showPercent
                      size="sm"
                    />
                  </div>

                  <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-stretch gap-2.5 lg:items-end">
                    {mysteryClaimed ? (
                      <div className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-accent-mint/35 bg-accent-mint-soft px-4 py-2.5 text-sm font-medium text-accent-mint">
                        <CheckCircle2 className="h-4 w-4" /> Bonus XP Claimed
                      </div>
                    ) : mysteryComplete ? (
                      <Button
                        variant="primary"
                        size="lg"
                        fullWidth
                        leftIcon={<Zap className="h-4 w-4" />}
                        onClick={() => handleClaim(mysteryQuest)}
                      >
                        Claim +{mysteryQuest.xpReward} Bonus XP
                      </Button>
                    ) : (
                      <Button
                        variant="cyan"
                        size="lg"
                        fullWidth
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                        onClick={() => handleQuestAction(mysteryQuest)}
                      >
                        {mysteryQuest.ctaLabel}
                      </Button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Card>
      </section>

      {/* 2. DAILY CHALLENGES */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">Daily Challenges</h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
              Bite-sized activities that refresh at local midnight ({dailyResetLabel} left).
            </p>
          </div>
          <Badge tone="neutral" variant="outline" size="sm">
            {dailySummary.completedCount} / {DAILY_QUESTS.length} complete
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {dailySummary.items.map(renderQuestCard)}
        </div>
      </section>

      {/* 3. WEEKLY CHALLENGES */}
      <section className="space-y-4 pt-2 border-t border-border-subtle">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">Weekly Challenges</h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
              Larger milestones with higher XP rewards. Resets every Monday ({weeklyResetLabel} left).
            </p>
          </div>
          <Badge tone="secondary" size="sm">
            Week of {state.questState.weeklyPeriodKey}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {weeklySummary.items.map(renderQuestCard)}
        </div>
      </section>

      {/* Interactive 5-Concept Revision Deck Modal */}
      <Modal
        open={revisionOpen}
        onClose={() => setRevisionOpen(false)}
        title="Quick Concept Revision Deck"
        description="Reveal each key takeaway and mark it reviewed to honestly progress today’s revision quest."
        size="lg"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-text-secondary">
              Reviewed today: {revisedCount} / {REVISION_CONCEPTS.length}
            </span>
            <Button variant="primary" size="sm" onClick={() => setRevisionOpen(false)}>
              Done Revising
            </Button>
          </div>
        }
      >
        <div className="space-y-3.5">
          {REVISION_CONCEPTS.map((card) => {
            const isRevealed = revealedCards.includes(card.id)
            const isReviewed = state.questState.dailyCounters.revisedConceptIds.includes(card.id)

            return (
              <div
                key={card.id}
                className={cn(
                  'rounded-[14px] border p-4 space-y-3 transition-colors',
                  isReviewed
                    ? 'border-accent-mint/35 bg-accent-mint-soft/20'
                    : 'border-border-subtle bg-void/50',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone={card.tone} size="sm">
                      {card.subject}
                    </Badge>
                    <span className="text-[11px] font-mono text-text-tertiary">{card.topic}</span>
                  </div>
                  {isReviewed && (
                    <Badge tone="mint" size="sm" icon={<Check className="h-3 w-3" />}>
                      Reviewed
                    </Badge>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-text-primary">{card.title}</h4>
                  <p className="mt-1 text-xs sm:text-sm text-text-secondary leading-relaxed">
                    {card.prompt}
                  </p>
                </div>

                {isRevealed || isReviewed ? (
                  <div className="space-y-2.5">
                    <div className="rounded-[10px] border border-accent-secondary/25 bg-accent-secondary-soft/35 p-3 text-xs text-text-primary leading-relaxed">
                      {card.takeaway}
                    </div>
                    {!isReviewed && (
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Check className="h-3.5 w-3.5 text-accent-mint" />}
                        onClick={() => handleMarkCardReviewed(card.id)}
                      >
                        Mark Concept Reviewed
                      </Button>
                    )}
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => handleToggleRevealCard(card.id)}
                  >
                    Reveal Takeaway
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      </Modal>
    </motion.div>
  )
}
