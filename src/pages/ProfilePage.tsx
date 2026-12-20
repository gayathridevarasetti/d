import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Award,
  Bookmark,
  Check,
  Edit3,
  Flame,
  Lock,
  RotateCcw,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react'
import { AVATAR_CATALOG, renderAvatarEmblem } from '@/data/avatars'
import { ARENA_SUBJECTS } from '@/data/arenaData'
import { formatRelativeTime, makeLevelKey, xpToLevel } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import { QuestAvatar } from '@/components/avatars/QuestAvatar'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Modal,
  PageHeader,
  ProgressBar,
  StreakIndicator,
  Tabs,
  XpIndicator,
  useToast,
} from '@/components/ui'
import { cn, formatNumber } from '@/lib/utils'
import type { AccentTone } from '@/types/navigation'

type ProfileTab = 'avatars' | 'history' | 'saved' | 'settings'

const RARITY_TONES: Record<string, AccentTone> = {
  Starter: 'neutral',
  Rare: 'secondary',
  Epic: 'primary',
  Legendary: 'amber',
}

const PROFILE_TABS = [
  { value: 'avatars', label: 'Avatars & Shop', icon: <ShoppingBag className="h-3.5 w-3.5" /> },
  { value: 'history', label: 'Activity & Quests', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { value: 'saved', label: 'Saved Notes', icon: <Bookmark className="h-3.5 w-3.5" /> },
  { value: 'settings', label: 'Preferences & Privacy', icon: <Settings2 className="h-3.5 w-3.5" /> },
] as const

export function ProfilePage() {
  const { showToast } = useToast()
  const {
    state,
    purchaseAvatar,
    selectAvatar,
    updateProfile,
    toggleSelectedSubject,
    toggleSavedAnswer,
    resetDemoProgress,
  } = useAppState()

  const [activeTab, setActiveTab] = useState<ProfileTab>('avatars')
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [draftName, setDraftName] = useState(state.profile.displayName)
  const [draftUsername, setDraftUsername] = useState(state.profile.username)
  const [draftBio, setDraftBio] = useState(state.profile.bio)
  const [draftCollege, setDraftCollege] = useState(state.profile.college)
  const [draftBranch, setDraftBranch] = useState(state.profile.branch)
  const [draftYear, setDraftYear] = useState(state.profile.academicYear)

  const levelInfo = xpToLevel(state.lifetimeXp)

  const completedTopicsCount = useMemo(() => {
    let count = 0
    for (const subject of ARENA_SUBJECTS) {
      for (const topic of subject.topics) {
        if (
          topic.levels.length > 0 &&
          topic.levels.every(
            (lvl) => state.levelProgress[makeLevelKey(subject.id, topic.id, lvl.id)]?.completed,
          )
        ) {
          count += 1
        }
      }
    }
    return count
  }, [state.levelProgress])

  const completedLevelsCount = useMemo(
    () => Object.values(state.levelProgress).filter((entry) => entry.completed).length,
    [state.levelProgress],
  )

  const ownedAvatars = AVATAR_CATALOG.filter((a) => state.ownedAvatarIds.includes(a.id))
  const shopAvatars = AVATAR_CATALOG.filter((a) => !state.ownedAvatarIds.includes(a.id))

  const savedNotes = useMemo(() => {
    const items: {
      answerId: string
      doubtTitle: string
      subjectName: string
      topicName: string
      approachLabel: string
      content: string
      authorName: string
    }[] = []

    for (const doubt of state.doubts) {
      for (const ans of doubt.answers) {
        if (state.savedAnswerIds.includes(ans.id)) {
          items.push({
            answerId: ans.id,
            doubtTitle: doubt.title,
            subjectName: doubt.subjectName,
            topicName: doubt.topicName,
            approachLabel: ans.approachLabel,
            content: ans.content,
            authorName: ans.isCurrentUser ? state.profile.displayName : ans.authorName,
          })
        }
      }
    }
    return items
  }, [state.doubts, state.savedAnswerIds, state.profile.displayName])

  const earnedBadges = useMemo(
    () => [
      {
        id: 'first-steps',
        label: 'First Steps',
        desc: 'Cleared a Learning Arena level',
        unlocked: completedLevelsCount >= 1,
        tone: 'mint' as AccentTone,
      },
      {
        id: 'streak-7',
        label: '7-Day Signal',
        desc: 'Maintained a 7-day learning streak',
        unlocked: state.streakDays >= 7,
        tone: 'amber' as AccentTone,
      },
      {
        id: 'collector',
        label: 'Crest Collector',
        desc: 'Own 3 or more avatars',
        unlocked: state.ownedAvatarIds.length >= 3,
        tone: 'primary' as AccentTone,
      },
      {
        id: 'curious-mind',
        label: 'Curious Mind',
        desc: 'Submitted a doubt to Community',
        unlocked: state.doubts.some((d) => d.isCurrentUser),
        tone: 'secondary' as AccentTone,
      },
    ],
    [completedLevelsCount, state.streakDays, state.ownedAvatarIds.length, state.doubts],
  )

  const handleBuyAvatar = (avatarId: string, name: string) => {
    const res = purchaseAvatar(avatarId)
    if (res.ok) {
      showToast({
        tone: 'xp',
        title: `Unlocked & equipped ${name}!`,
        description: 'Your new avatar is now synced across Profile, Community, and Compete.',
      })
    } else {
      showToast({
        tone: 'warning',
        title: 'Cannot unlock yet',
        description: res.reason ?? 'Insufficient XP balance.',
      })
    }
  }

  const handleEquipAvatar = (avatarId: string, name: string) => {
    selectAvatar(avatarId)
    showToast({
      tone: 'success',
      title: `Equipped ${name}`,
      description: 'Updated across your top bar, Community posts, and Leaderboard.',
      durationMs: 2200,
    })
  }

  const openEditModal = () => {
    setDraftName(state.profile.displayName)
    setDraftUsername(state.profile.username)
    setDraftBio(state.profile.bio)
    setDraftCollege(state.profile.college)
    setDraftBranch(state.profile.branch)
    setDraftYear(state.profile.academicYear)
    setEditModalOpen(true)
  }

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfile({
      displayName: draftName.trim() || state.profile.displayName,
      username: draftUsername.trim().replace(/^@/, '') || state.profile.username,
      bio: draftBio.trim(),
      college: draftCollege.trim() || state.profile.college,
      branch: draftBranch.trim() || state.profile.branch,
      academicYear: draftYear.trim() || state.profile.academicYear,
    })
    setEditModalOpen(false)
    showToast({
      tone: 'success',
      title: 'Profile updated',
      description: 'Identity saved locally for this prototype session.',
    })
  }

  const toggleNotification = (key: keyof typeof state.profile.notifications) => {
    updateProfile({
      notifications: {
        ...state.profile.notifications,
        [key]: !state.profile.notifications[key],
      },
    })
  }

  const togglePrivacy = (key: keyof typeof state.profile.privacy) => {
    updateProfile({
      privacy: {
        ...state.profile.privacy,
        [key]: !state.profile.privacy[key],
      },
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 pb-8"
    >
      <PageHeader
        eyebrow={
          <Badge tone="primary" dot size="sm">
            Student Identity &amp; XP Shop
          </Badge>
        }
        title="Profile"
        description="Customize your student identity, spend earned XP on unlockable geometric avatars, and track your learning footprint across st. QUEST."
        actions={
          <Button
            variant="secondary"
            leftIcon={<Edit3 className="h-4 w-4" />}
            onClick={openEditModal}
          >
            Edit Identity
          </Button>
        }
      />

      {/* Personal Identity Hero Card */}
      <Card variant="accent" padding="lg" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <QuestAvatar
            name={state.profile.displayName}
            avatarId={state.selectedAvatarId}
            size="xl"
            status="online"
            ringClassName="ring-2 ring-accent-primary/45"
          />
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-text-primary">
                {state.profile.displayName}
              </h2>
              <span className="font-mono text-xs text-text-tertiary">
                @{state.profile.username}
              </span>
            </div>
            <p className="text-sm text-text-secondary leading-relaxed max-w-xl">
              {state.profile.bio}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge tone="neutral" variant="outline" size="sm">
                {state.profile.college}
              </Badge>
              <Badge tone="secondary" size="sm">
                {state.profile.branch}
              </Badge>
              <Badge tone="neutral" size="sm">
                {state.profile.academicYear}
              </Badge>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-center gap-3 rounded-[14px] border border-border-subtle bg-void/55 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <XpIndicator xp={state.xp} level={levelInfo.level} />
            <StreakIndicator days={state.streakDays} />
          </div>
          <ProgressBar
            label={`Level ${levelInfo.level} progress`}
            value={levelInfo.currentLevelXp}
            max={levelInfo.nextLevelXp}
            valueLabel={`${levelInfo.currentLevelXp} / ${levelInfo.nextLevelXp} XP`}
            tone="primary"
            size="sm"
          />
          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="rounded-[10px] bg-surface/75 px-2 py-2">
              <p className="font-mono text-sm font-bold text-text-primary">
                {completedLevelsCount}
              </p>
              <p className="text-[10px] text-text-tertiary">Levels</p>
            </div>
            <div className="rounded-[10px] bg-surface/75 px-2 py-2">
              <p className="font-mono text-sm font-bold text-text-primary">
                {completedTopicsCount}
              </p>
              <p className="text-[10px] text-text-tertiary">Topics Done</p>
            </div>
            <div className="rounded-[10px] bg-surface/75 px-2 py-2">
              <p className="font-mono text-sm font-bold text-text-primary">
                {ownedAvatars.length}/{AVATAR_CATALOG.length}
              </p>
              <p className="text-[10px] text-text-tertiary">Avatars</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Earned Badges Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {earnedBadges.map((b) => (
          <Card
            key={b.id}
            variant="default"
            padding="sm"
            className={cn('flex items-center gap-3', !b.unlocked && 'opacity-60')}
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-border-default bg-surface-overlay">
              {b.unlocked ? (
                <Award className="h-4 w-4 text-accent-amber" />
              ) : (
                <Lock className="h-4 w-4 text-text-tertiary" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-primary truncate">{b.label}</p>
              <p className="text-[11px] text-text-tertiary truncate">{b.desc}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs
        options={[...PROFILE_TABS]}
        value={activeTab}
        onChange={setActiveTab}
        variant="pill"
        ariaLabel="Profile sections"
      />

      {/* TAB 1: Avatar Collection & XP Shop */}
      {activeTab === 'avatars' && (
        <div className="space-y-7">
          {/* Owned Collection */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-text-primary">
                  Your Avatar Collection ({ownedAvatars.length})
                </h2>
                <p className="text-xs text-text-secondary">
                  Equip any owned avatar to sync instantly across Profile, Community, and Compete.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ownedAvatars.map((avatar) => {
                const isEquipped = state.selectedAvatarId === avatar.id
                return (
                  <Card
                    key={avatar.id}
                    variant={isEquipped ? 'accent' : 'default'}
                    padding="md"
                    className="flex flex-col items-center text-center gap-3"
                  >
                    <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-border-default shadow-lg">
                      {renderAvatarEmblem(avatar.id)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-center gap-1.5">
                        <h3 className="text-sm font-semibold text-text-primary">{avatar.name}</h3>
                        <Badge tone={RARITY_TONES[avatar.rarity]} size="sm">
                          {avatar.rarity}
                        </Badge>
                      </div>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {avatar.tagline}
                      </p>
                    </div>
                    <Button
                      variant={isEquipped ? 'outline' : 'secondary'}
                      size="sm"
                      fullWidth
                      disabled={isEquipped}
                      leftIcon={isEquipped ? <Check className="h-3.5 w-3.5 text-accent-mint" /> : undefined}
                      onClick={() => handleEquipAvatar(avatar.id, avatar.name)}
                    >
                      {isEquipped ? 'Equipped' : 'Equip Avatar'}
                    </Button>
                  </Card>
                )
              })}
            </div>
          </section>

          {/* Avatar Shop */}
          <section className="space-y-4 pt-2 border-t border-border-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-text-primary">Avatar Shop</h2>
                <p className="text-xs text-text-secondary">
                  Unlock permanent crests using accumulated XP. Purchases deduct from your live XP balance.
                </p>
              </div>
              <Badge tone="primary" size="md" icon={<Zap className="h-3.5 w-3.5" />}>
                Balance: {formatNumber(state.xp)} XP
              </Badge>
            </div>

            {shopAvatars.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-5 w-5 text-accent-amber" />}
                title="Collection complete!"
                description="You unlocked every avatar currently available in the st. QUEST XP shop."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {shopAvatars.map((avatar) => {
                  const canAfford = state.xp >= avatar.priceXp
                  return (
                    <Card
                      key={avatar.id}
                      variant="default"
                      padding="md"
                      className="flex flex-col items-center text-center gap-3"
                    >
                      <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-border-default">
                        <div className={cn(!canAfford && 'opacity-55 grayscale-[30%]')}>
                          {renderAvatarEmblem(avatar.id)}
                        </div>
                        {!canAfford && (
                          <span className="absolute inset-0 flex items-center justify-center bg-void/45">
                            <Lock className="h-5 w-5 text-text-primary" />
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 flex-1">
                        <div className="flex items-center justify-center gap-1.5">
                          <h3 className="text-sm font-semibold text-text-primary">{avatar.name}</h3>
                          <Badge tone={RARITY_TONES[avatar.rarity]} size="sm">
                            {avatar.rarity}
                          </Badge>
                        </div>
                        <p className="text-xs text-text-secondary leading-relaxed">
                          {avatar.tagline}
                        </p>
                      </div>

                      <div className="w-full space-y-1.5 pt-1">
                        <Button
                          variant={canAfford ? 'primary' : 'secondary'}
                          size="sm"
                          fullWidth
                          disabled={!canAfford}
                          leftIcon={
                            canAfford ? (
                              <Zap className="h-3.5 w-3.5" />
                            ) : (
                              <Lock className="h-3.5 w-3.5" />
                            )
                          }
                          onClick={() => handleBuyAvatar(avatar.id, avatar.name)}
                        >
                          Buy with {formatNumber(avatar.priceXp)} XP
                        </Button>
                        {!canAfford && (
                          <p className="text-[11px] font-mono text-accent-amber">
                            Need {formatNumber(avatar.priceXp - state.xp)} more XP
                          </p>
                        )}
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Activity History & Completed Quests */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card variant="default" padding="md">
            <CardHeader
              title="Activity History"
              subtitle="Live log synced with your quizzes, doubts, answers, and avatar unlocks."
            />
            <ul className="divide-y divide-border-subtle">
              {state.activityLog.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-primary">{entry.title}</p>
                    <p className="text-xs text-text-secondary truncate">{entry.detail}</p>
                    <p className="font-mono text-[10px] text-text-tertiary mt-0.5">
                      {formatRelativeTime(entry.createdAt)}
                    </p>
                  </div>
                  {entry.xpDelta !== undefined && (
                    <Badge tone={entry.xpDelta >= 0 ? 'mint' : 'coral'} size="sm">
                      {entry.xpDelta >= 0 ? `+${entry.xpDelta}` : entry.xpDelta} XP
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          <Card variant="default" padding="md">
            <CardHeader
              title="Completed Quests"
              subtitle="Levels cleared for the first time across Learning Arena."
            />
            {state.completedQuests.length === 0 ? (
              <p className="text-xs text-text-tertiary">Complete a level to log it here.</p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {state.completedQuests.map((quest) => (
                  <li key={quest.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">{quest.title}</p>
                      <p className="text-xs text-text-tertiary">{quest.subjectName}</p>
                    </div>
                    <Badge tone="primary" size="sm">
                      +{quest.xpEarned} XP
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: Saved Notes */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          {savedNotes.length === 0 ? (
            <EmptyState
              icon={<Bookmark className="h-5 w-5 text-accent-amber" />}
              title="No saved notes yet"
              description="Bookmark useful community answers inside Community to build your personal quick-revision library."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {savedNotes.map((note) => (
                <Card key={note.answerId} variant="default" padding="md" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="secondary" size="sm">
                        {note.subjectName}
                      </Badge>
                      <Badge tone="mint" size="sm">
                        {note.approachLabel}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSavedAnswer(note.answerId)}
                      className="text-xs text-accent-amber hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <h3 className="text-sm font-semibold text-text-primary">{note.doubtTitle}</h3>
                  <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                    {note.content}
                  </p>
                  <p className="text-[11px] text-text-tertiary">By {note.authorName}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Preferences & Privacy */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card variant="default" padding="md" className="space-y-5">
            <CardHeader
              title="Learning Preferences"
              subtitle="Adjust prioritized subjects and daily cadence."
            />

            <div className="space-y-2">
              <p className="text-xs font-medium text-text-secondary">Priority Subjects</p>
              <div className="flex flex-wrap gap-2">
                {ARENA_SUBJECTS.map((sub) => {
                  const selected = state.profile.selectedSubjects.includes(sub.id)
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => toggleSelectedSubject(sub.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                        selected
                          ? 'border-accent-primary/50 bg-accent-primary-soft text-text-primary'
                          : 'border-border-subtle bg-void/50 text-text-tertiary hover:text-text-secondary',
                      )}
                    >
                      {selected && <Check className="h-3 w-3 text-accent-mint" />}
                      {sub.shortName}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border-subtle">
              <label className="space-y-1 text-xs text-text-secondary">
                <span>Daily Goal</span>
                <select
                  value={state.profile.dailyGoalMinutes}
                  onChange={(e) => updateProfile({ dailyGoalMinutes: Number(e.target.value) })}
                  className="h-9 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
                >
                  <option value={5}>5 min / day</option>
                  <option value={10}>10 min / day</option>
                  <option value={15}>15 min / day</option>
                  <option value={30}>30 min / day</option>
                </select>
              </label>

              <label className="space-y-1 text-xs text-text-secondary">
                <span>Preferred Explanation Style</span>
                <select
                  value={state.profile.learningStyle}
                  onChange={(e) =>
                    updateProfile({
                      learningStyle: e.target.value as typeof state.profile.learningStyle,
                    })
                  }
                  className="h-9 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
                >
                  <option>Visual &amp; Interactive</option>
                  <option>Problem-first</option>
                  <option>Concise Notes</option>
                </select>
              </label>
            </div>
          </Card>

          <Card variant="default" padding="md" className="space-y-5">
            <CardHeader
              title="Notifications &amp; Privacy"
              subtitle="Local demo preferences persisted in your browser."
            />

            <div className="space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                <Flame className="h-3.5 w-3.5 text-accent-amber" /> Notifications
              </p>
              {(
                [
                  ['streakReminders', 'Daily streak reminder cues'],
                  ['communityReplies', 'Replies on my posted doubts'],
                  ['leaderboardUpdates', 'Weekly leaderboard summary'],
                  ['breakPrompt', '5-minute Entertainment unlock popup'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleNotification(key)}
                  className="flex w-full items-center justify-between rounded-[10px] border border-border-subtle bg-void/45 px-3 py-2.5 text-xs text-text-secondary hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  <span>{label}</span>
                  <Badge tone={state.profile.notifications[key] ? 'mint' : 'neutral'} size="sm">
                    {state.profile.notifications[key] ? 'On' : 'Off'}
                  </Badge>
                </button>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-border-subtle">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                <ShieldCheck className="h-3.5 w-3.5 text-accent-mint" /> Privacy
              </p>
              {(
                [
                  ['showOnGlobalLeaderboard', 'Appear on global leaderboard'],
                  ['showCollegeOnProfile', 'Show college badge on profile'],
                  ['allowFriendsComparison', 'Allow friends ranking view'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => togglePrivacy(key)}
                  className="flex w-full items-center justify-between rounded-[10px] border border-border-subtle bg-void/45 px-3 py-2.5 text-xs text-text-secondary hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  <span>{label}</span>
                  <Badge tone={state.profile.privacy[key] ? 'secondary' : 'neutral'} size="sm">
                    {state.profile.privacy[key] ? 'Visible' : 'Hidden'}
                  </Badge>
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-border-subtle flex items-center justify-between gap-3">
              <span className="text-[11px] text-text-tertiary">
                Reset localStorage state back to fresh demo defaults.
              </span>
              <Button
                variant="danger"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => {
                  resetDemoProgress()
                  showToast({
                    tone: 'info',
                    title: 'Demo state reset',
                    description: 'Progress, XP, doubts, and 5-minute timer restored to default.',
                  })
                }}
              >
                Reset Demo
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Edit Identity Modal */}
      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Personal Identity"
        description="Updates apply immediately across your Profile, Community posts, and Leaderboard row."
        size="md"
      >
        <form onSubmit={handleSaveIdentity} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Full Name</span>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                required
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
              />
            </label>
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Username</span>
              <input
                type="text"
                value={draftUsername}
                onChange={(e) => setDraftUsername(e.target.value)}
                required
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs text-text-secondary">
            <span>Bio</span>
            <textarea
              rows={2}
              value={draftBio}
              onChange={(e) => setDraftBio(e.target.value)}
              className="w-full rounded-[10px] border border-border-default bg-void/70 px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs text-text-secondary">
              <span>College</span>
              <input
                type="text"
                value={draftCollege}
                onChange={(e) => setDraftCollege(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Branch</span>
              <input
                type="text"
                value={draftBranch}
                onChange={(e) => setDraftBranch(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Academic Year</span>
              <input
                type="text"
                value={draftYear}
                onChange={(e) => setDraftYear(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Identity
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  )
}
