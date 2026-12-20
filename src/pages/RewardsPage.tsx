import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Award,
  BookOpen,
  Check,
  Coffee,
  Crown,
  History,
  Lock,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { REWARD_CATALOG } from '@/data/rewardsData'
import { formatRelativeTime, xpToLevel } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  Tabs,
  useToast,
} from '@/components/ui'
import { cn, formatNumber } from '@/lib/utils'
import type { RewardCategory, RewardItem } from '@/types/app'

const ICON_MAP: Record<string, LucideIcon> = {
  Award,
  BookOpen,
  Coffee,
  Crown,
  Shield,
  Sparkles,
}

type RewardsTab = 'catalogue' | 'owned' | 'history'

const CATEGORIES: ('All' | RewardCategory)[] = [
  'All',
  'Learning Boosts',
  'Profile Perks',
  'Titles & Emblems',
  'Campus Demo',
]

export function RewardsPage() {
  const { showToast } = useToast()
  const { state, redeemReward } = useAppState()

  const [tab, setTab] = useState<RewardsTab>('catalogue')
  const [category, setCategory] = useState<'All' | RewardCategory>('All')
  const [pendingReward, setPendingReward] = useState<RewardItem | null>(null)

  const levelInfo = xpToLevel(state.lifetimeXp)
  const redeemedIds = useMemo(
    () => new Set(state.rewardRedemptions.map((r) => r.rewardId)),
    [state.rewardRedemptions],
  )

  const filteredRewards =
    category === 'All'
      ? REWARD_CATALOG
      : REWARD_CATALOG.filter((item) => item.category === category)

  const ownedRewards = REWARD_CATALOG.filter((item) => redeemedIds.has(item.id))

  const checkEligibility = (item: RewardItem): { eligible: boolean; reason?: string } => {
    if (redeemedIds.has(item.id)) return { eligible: false, reason: 'Already redeemed' }
    if (item.minLevel && levelInfo.level < item.minLevel) {
      return { eligible: false, reason: `Requires Level ${item.minLevel}` }
    }
    if (item.minStreak && state.streakDays < item.minStreak) {
      return { eligible: false, reason: `Requires ${item.minStreak}-day streak` }
    }
    if (state.xp < item.costXp) {
      return { eligible: false, reason: `Need ${formatNumber(item.costXp - state.xp)} more XP` }
    }
    return { eligible: true }
  }

  const handleConfirmRedeem = () => {
    if (!pendingReward) return
    const res = redeemReward(pendingReward.id)
    if (res.ok) {
      showToast({
        tone: 'xp',
        title: `Redeemed ${pendingReward.title}`,
        description: 'Recorded as a demo reward inside your Rewards inventory.',
      })
    } else {
      showToast({
        tone: 'warning',
        title: 'Cannot redeem reward',
        description: res.reason ?? 'Check balance or eligibility.',
      })
    }
    setPendingReward(null)
  }

  const achievements = [
    {
      id: 'ach-xp-1000',
      title: '1,000+ Lifetime XP',
      unlocked: state.lifetimeXp >= 1000,
    },
    {
      id: 'ach-streak-7',
      title: '7-Day Consistent Streak',
      unlocked: state.streakDays >= 7,
    },
    {
      id: 'ach-first-reward',
      title: 'First Reward Redeemed',
      unlocked: state.rewardRedemptions.length >= 1,
    },
    {
      id: 'ach-level-5',
      title: 'Reached Level 5',
      unlocked: levelInfo.level >= 5,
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
            <Badge tone="amber" dot size="sm">
              XP Rewards Centre
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              Demo rewards only
            </Badge>
          </>
        }
        title="Rewards"
        description="Redeem spendable XP for digital perks and demo partner placeholders. Lifetime XP never decreases when you redeem."
      />

      {/* Separated Spendable vs Lifetime XP Balance Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card variant="accent" padding="md" className="space-y-1">
          <p className="text-xs text-text-secondary">Spendable XP Balance</p>
          <p className="font-display text-2xl font-bold text-text-primary font-tabular inline-flex items-center gap-1.5">
            <Zap className="h-5 w-5 text-accent-primary" />
            {formatNumber(state.xp)}
          </p>
          <p className="text-[11px] text-text-tertiary">Available for rewards &amp; avatars</p>
        </Card>

        <Card variant="default" padding="md" className="space-y-1">
          <p className="text-xs text-text-secondary">Lifetime Earned XP</p>
          <p className="font-display text-2xl font-bold text-accent-secondary font-tabular">
            {formatNumber(state.lifetimeXp)}
          </p>
          <p className="text-[11px] text-text-tertiary">
            Level {levelInfo.level} · Never deducted on redemption
          </p>
        </Card>

        <Card variant="default" padding="md" className="space-y-1">
          <p className="text-xs text-text-secondary">Redeemed Rewards</p>
          <p className="font-display text-2xl font-bold text-accent-mint font-tabular">
            {state.rewardRedemptions.length} / {REWARD_CATALOG.length}
          </p>
          <p className="text-[11px] text-text-tertiary">No real-world prizes fulfilled in demo</p>
        </Card>
      </div>

      <Tabs
        options={[
          { value: 'catalogue', label: 'Catalogue', icon: <Trophy className="h-3.5 w-3.5" /> },
          {
            value: 'owned',
            label: 'Owned & Achievements',
            icon: <Award className="h-3.5 w-3.5" />,
            badge: ownedRewards.length,
          },
          {
            value: 'history',
            label: 'Redemption History',
            icon: <History className="h-3.5 w-3.5" />,
            badge: state.rewardRedemptions.length,
          },
        ]}
        value={tab}
        onChange={setTab}
        variant="pill"
        ariaLabel="Rewards sections"
      />

      {tab === 'catalogue' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'h-8 rounded-full border px-3.5 text-xs font-medium cursor-pointer',
                  category === cat
                    ? 'border-accent-amber/50 bg-accent-amber-soft text-accent-amber'
                    : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary',
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRewards.map((item) => {
              const Icon = ICON_MAP[item.iconName] ?? Trophy
              const isOwned = redeemedIds.has(item.id)
              const status = checkEligibility(item)

              return (
                <Card
                  key={item.id}
                  variant="default"
                  padding="md"
                  className={cn(
                    'flex flex-col justify-between gap-4',
                    isOwned && 'border-accent-mint/35 bg-surface/80',
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border-default bg-surface-overlay text-accent-amber">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="flex flex-wrap gap-1.5 justify-end">
                        <Badge tone="neutral" variant="outline" size="sm">
                          Demo Reward
                        </Badge>
                        {isOwned && (
                          <Badge tone="mint" size="sm" icon={<Check className="h-3 w-3" />}>
                            Owned
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[11px] font-mono text-text-tertiary">{item.category}</p>
                      <h3 className="text-base font-semibold text-text-primary">{item.title}</h3>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {(item.minLevel || item.minStreak) && (
                      <div className="flex flex-wrap gap-1.5">
                        {item.minLevel && (
                          <Badge
                            tone={levelInfo.level >= item.minLevel ? 'mint' : 'neutral'}
                            size="sm"
                          >
                            Level {item.minLevel}+
                          </Badge>
                        )}
                        {item.minStreak && (
                          <Badge
                            tone={state.streakDays >= item.minStreak ? 'mint' : 'neutral'}
                            size="sm"
                          >
                            {item.minStreak}d streak
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-border-subtle">
                    <Button
                      variant={isOwned ? 'outline' : status.eligible ? 'primary' : 'secondary'}
                      size="sm"
                      fullWidth
                      disabled={!status.eligible}
                      leftIcon={
                        isOwned ? (
                          <Check className="h-3.5 w-3.5 text-accent-mint" />
                        ) : status.eligible ? (
                          <Zap className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )
                      }
                      onClick={() => setPendingReward(item)}
                    >
                      {isOwned ? 'Redeemed' : `Redeem for ${formatNumber(item.costXp)} XP`}
                    </Button>
                    {!isOwned && !status.eligible && status.reason && (
                      <p className="text-center text-[11px] font-mono text-accent-amber">
                        {status.reason}
                      </p>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'owned' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Unlocked Achievements</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {achievements.map((ach) => (
                <Card
                  key={ach.id}
                  variant="default"
                  padding="sm"
                  className={cn('flex items-center gap-3', !ach.unlocked && 'opacity-55')}
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-border-default bg-surface-overlay">
                    {ach.unlocked ? (
                      <Award className="h-4 w-4 text-accent-amber" />
                    ) : (
                      <Lock className="h-4 w-4 text-text-tertiary" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-text-primary truncate">{ach.title}</p>
                    <p className="text-[11px] text-text-tertiary">
                      {ach.unlocked ? 'Unlocked' : 'In progress'}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Owned Demo Rewards</h2>
            {ownedRewards.length === 0 ? (
              <EmptyState
                icon={<Trophy className="h-5 w-5 text-accent-amber" />}
                title="No rewards redeemed yet"
                description="Explore the Catalogue to redeem your spendable XP for digital perks."
                action={
                  <Button variant="primary" size="sm" onClick={() => setTab('catalogue')}>
                    Browse Catalogue
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ownedRewards.map((item) => (
                  <Card key={item.id} variant="accent" padding="md" className="space-y-2">
                    <Badge tone="mint" size="sm" icon={<Check className="h-3 w-3" />}>
                      Owned · Demo
                    </Badge>
                    <h3 className="text-sm font-semibold text-text-primary">{item.title}</h3>
                    <p className="text-xs text-text-secondary leading-relaxed">{item.demoNote}</p>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'history' &&
        (state.rewardRedemptions.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5 text-text-tertiary" />}
            title="No redemption history"
            description="Every redeemed demo reward and XP deduction will be logged here."
          />
        ) : (
          <Card variant="default" padding="none" className="overflow-hidden">
            <ul className="divide-y divide-border-subtle">
              {state.rewardRedemptions.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-medium text-text-primary">{entry.title}</p>
                    <p className="text-xs text-text-tertiary">
                      {entry.category} · {formatRelativeTime(entry.redeemedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Badge tone="mint" size="sm">
                      {entry.status}
                    </Badge>
                    <span className="font-mono text-xs font-semibold text-accent-coral">
                      -{formatNumber(entry.costXp)} XP
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))}

      {/* Confirm Redemption Modal */}
      <Modal
        open={Boolean(pendingReward)}
        onClose={() => setPendingReward(null)}
        title="Confirm Reward Redemption"
        description="This deducts spendable XP only. Your lifetime XP and level remain unchanged."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingReward(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmRedeem}>
              Confirm Redeem
            </Button>
          </>
        }
      >
        {pendingReward && (
          <div className="space-y-3 text-sm">
            <p className="font-semibold text-text-primary">{pendingReward.title}</p>
            <p className="text-xs text-text-secondary leading-relaxed">
              {pendingReward.demoNote}
            </p>
            <div className="rounded-[12px] border border-border-subtle bg-void/50 p-3.5 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-text-tertiary">Current spendable XP</span>
                <span className="text-text-primary">{formatNumber(state.xp)} XP</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-tertiary">Cost</span>
                <span className="text-accent-coral">-{formatNumber(pendingReward.costXp)} XP</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-1.5">
                <span className="text-text-secondary">Balance after</span>
                <span className="text-accent-mint font-semibold">
                  {formatNumber(state.xp - pendingReward.costXp)} XP
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  )
}
