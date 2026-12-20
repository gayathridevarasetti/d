import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Check,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Target,
  UserPlus,
  UsersRound,
  Zap,
} from 'lucide-react'
import { ARENA_SUBJECTS } from '@/data/arenaData'
import { AVATAR_CATALOG } from '@/data/avatars'
import { formatRelativeTime } from '@/config/constants'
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
  Tabs,
  useToast,
} from '@/components/ui'
import { cn, formatNumber } from '@/lib/utils'
import type { SquadMember, StudySquad } from '@/types/app'

type SquadTab = 'my-squads' | 'browse' | 'invites'

export function StudySquadsPage() {
  const { showToast } = useToast()
  const {
    state,
    createSquad,
    joinSquad,
    leaveSquad,
    postSquadMessage,
    updateSquadWeeklyGoal,
    respondSquadInvitation,
  } = useAppState()

  const [tab, setTab] = useState<SquadTab>('my-squads')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [activeSquadId, setActiveSquadId] = useState<string | null>(null)
  const [chatInput, setChatInput] = useState('')
  const [goalDraft, setGoalDraft] = useState('')

  // Create squad modal state
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newSubjects, setNewSubjects] = useState<string[]>(['dsa'])
  const [newAvatarId, setNewAvatarId] = useState(state.selectedAvatarId)
  const [newGoalXp, setNewGoalXp] = useState(1200)

  const mySquads = useMemo(() => state.squads.filter((s) => s.isJoined), [state.squads])
  const pendingInvites = useMemo(
    () => state.squadInvitations.filter((inv) => inv.status === 'pending'),
    [state.squadInvitations],
  )

  const browseList = useMemo(
    () =>
      subjectFilter === 'all'
        ? state.squads
        : state.squads.filter((s) => s.subjectIds.includes(subjectFilter)),
    [state.squads, subjectFilter],
  )

  const activeSquad: StudySquad | null = activeSquadId
    ? state.squads.find((s) => s.id === activeSquadId) ?? null
    : null

  const getMembersWithUser = (squad: StudySquad): SquadMember[] => {
    const base = [...squad.members]
    if (squad.isJoined) {
      base.unshift({
        id: 'current-user',
        name: state.profile.displayName,
        handle: `@${state.profile.username}`,
        college: state.profile.college,
        role: squad.members.length === 0 ? 'Leader' : 'Member',
        avatarId: state.selectedAvatarId,
        tone: 'primary',
        weeklyXpContribution: state.weeklyXp,
        isCurrentUser: true,
      })
    }
    return base.sort((a, b) => b.weeklyXpContribution - a.weeklyXpContribution)
  }

  const getTeamWeeklyXp = (squad: StudySquad) =>
    getMembersWithUser(squad).reduce((sum, m) => sum + m.weeklyXpContribution, 0)

  const handleToggleNewSubject = (id: string) => {
    setNewSubjects((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id],
    )
  }

  const handleCreateSquad = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim() || !newDesc.trim()) return
    const created = createSquad({
      name: newName,
      description: newDesc,
      subjectIds: newSubjects,
      avatarId: newAvatarId,
      weeklyGoalXp: newGoalXp,
    })
    setNewName('')
    setNewDesc('')
    setNewSubjects(['dsa'])
    setNewGoalXp(1200)
    setCreateOpen(false)
    setTab('my-squads')
    setGoalDraft(String(created.weeklyGoalXp))
    setActiveSquadId(created.id)
    showToast({
      tone: 'success',
      title: `Created "${created.name}"`,
      description: 'Your squad is now live with a weekly team target.',
    })
  }

  const handleOpenSquad = (squad: StudySquad) => {
    setActiveSquadId(squad.id)
    setGoalDraft(String(squad.weeklyGoalXp))
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeSquad || !chatInput.trim()) return
    postSquadMessage(activeSquad.id, chatInput)
    setChatInput('')
  }

  const handleUpdateGoal = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeSquad) return
    const parsed = Number(goalDraft)
    if (!Number.isFinite(parsed) || parsed < 200) return
    updateSquadWeeklyGoal(activeSquad.id, parsed)
    showToast({
      tone: 'info',
      title: 'Weekly team goal updated',
      description: `New target set to ${formatNumber(Math.round(parsed))} XP.`,
      durationMs: 2200,
    })
  }

  const renderSquadCard = (squad: StudySquad) => {
    const members = getMembersWithUser(squad)
    const teamXp = getTeamWeeklyXp(squad)
    const pct = Math.min(100, Math.round((teamXp / squad.weeklyGoalXp) * 100))

    return (
      <Card
        key={squad.id}
        variant="default"
        padding="md"
        className={cn(
          'flex flex-col justify-between gap-4',
          squad.isJoined && 'border-accent-mint/30',
        )}
      >
        <div className="space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <QuestAvatar name={squad.name} avatarId={squad.avatarId} size="md" />
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-text-primary truncate">{squad.name}</h3>
                <p className="text-[11px] font-mono text-text-tertiary">
                  {members.length} member{members.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <Badge tone={squad.isJoined ? 'mint' : 'neutral'} size="sm" dot={squad.isJoined}>
              {squad.isJoined ? 'Joined' : 'Open'}
            </Badge>
          </div>

          <p className="text-xs text-text-secondary leading-relaxed">{squad.description}</p>

          <div className="flex flex-wrap gap-1.5">
            {squad.subjectIds.map((sid) => {
              const sub = ARENA_SUBJECTS.find((s) => s.id === sid)
              return (
                <Badge key={sid} tone={sub?.tone ?? 'neutral'} variant="outline" size="sm">
                  {sub?.shortName ?? sid.toUpperCase()}
                </Badge>
              )
            })}
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-border-subtle">
          <ProgressBar
            label={`Weekly XP (${formatNumber(teamXp)} / ${formatNumber(squad.weeklyGoalXp)})`}
            value={pct}
            tone={pct >= 100 ? 'mint' : squad.tone}
            showPercent
            size="sm"
          />

          <div className="flex items-center justify-between gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="flex-1"
              onClick={() => handleOpenSquad(squad)}
            >
              View Squad
            </Button>
            {squad.isJoined ? (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
                onClick={() => {
                  leaveSquad(squad.id)
                  showToast({
                    tone: 'info',
                    title: `Left "${squad.name}"`,
                    durationMs: 2200,
                  })
                }}
              >
                Leave
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                onClick={() => {
                  joinSquad(squad.id)
                  showToast({
                    tone: 'success',
                    title: `Joined "${squad.name}"!`,
                    description: 'Your weekly XP now contributes to the team goal.',
                  })
                }}
              >
                Join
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
      className="space-y-6 pb-8"
    >
      <PageHeader
        eyebrow={
          <>
            <Badge tone="mint" dot size="sm">
              Collaborative Learning
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              Seeded demo peers
            </Badge>
          </>
        }
        title="Study Squads"
        description="Build momentum inside small engineering squads, set shared weekly XP goals, and track member contributions. Peer accounts shown are local demo seeds."
        actions={
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Create Squad
          </Button>
        }
      />

      <Tabs
        options={[
          {
            value: 'my-squads',
            label: 'My Squads',
            icon: <UsersRound className="h-3.5 w-3.5" />,
            badge: mySquads.length,
          },
          {
            value: 'browse',
            label: 'Browse Squads',
            icon: <Sparkles className="h-3.5 w-3.5" />,
            badge: state.squads.length,
          },
          {
            value: 'invites',
            label: 'Invitations',
            icon: <Mail className="h-3.5 w-3.5" />,
            badge: pendingInvites.length,
          },
        ]}
        value={tab}
        onChange={setTab}
        variant="pill"
        ariaLabel="Study Squads sections"
      />

      {/* MY SQUADS */}
      {tab === 'my-squads' &&
        (mySquads.length === 0 ? (
          <EmptyState
            icon={<UsersRound className="h-5 w-5 text-accent-mint" />}
            title="You haven’t joined a squad yet"
            description="Browse open squads or create your own circle with custom subject goals."
            action={
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                  Create Squad
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setTab('browse')}>
                  Browse Squads
                </Button>
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {mySquads.map(renderSquadCard)}
          </div>
        ))}

      {/* BROWSE SQUADS */}
      {tab === 'browse' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={cn(
                'h-8 rounded-full border px-3.5 text-xs font-medium cursor-pointer',
                subjectFilter === 'all'
                  ? 'border-accent-primary/55 bg-accent-primary-soft text-text-primary'
                  : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary',
              )}
            >
              All Subjects
            </button>
            {ARENA_SUBJECTS.slice(0, 6).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubjectFilter(s.id)}
                className={cn(
                  'h-8 rounded-full border px-3.5 text-xs font-medium cursor-pointer',
                  subjectFilter === s.id
                    ? 'border-accent-secondary/55 bg-accent-secondary-soft text-accent-secondary'
                    : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary',
                )}
              >
                {s.shortName}
              </button>
            ))}
          </div>

          {browseList.length === 0 ? (
            <EmptyState
              icon={<UsersRound className="h-5 w-5 text-text-tertiary" />}
              title="No squads for this subject yet"
              description="Be the first to start a study circle for this track."
              action={
                <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                  Create Squad
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {browseList.map(renderSquadCard)}
            </div>
          )}
        </div>
      )}

      {/* INVITATIONS */}
      {tab === 'invites' &&
        (pendingInvites.length === 0 ? (
          <EmptyState
            icon={<Mail className="h-5 w-5 text-accent-secondary" />}
            title="No pending invitations"
            description="You’re all caught up. Browse open squads to join a new weekly team target."
          />
        ) : (
          <div className="space-y-3.5">
            {pendingInvites.map((inv) => (
              <Card
                key={inv.id}
                variant="default"
                padding="md"
                className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <QuestAvatar name={inv.squadName} avatarId={inv.avatarId} size="md" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-text-primary">{inv.squadName}</h3>
                      <Badge tone="amber" size="sm">
                        Pending Invite
                      </Badge>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">{inv.description}</p>
                    <p className="text-[11px] font-mono text-text-tertiary">
                      Invited by {inv.invitedBy} · {formatRelativeTime(inv.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      respondSquadInvitation(inv.id, false)
                      showToast({ tone: 'info', title: 'Invitation declined', durationMs: 2000 })
                    }}
                  >
                    Decline
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Check className="h-3.5 w-3.5" />}
                    onClick={() => {
                      respondSquadInvitation(inv.id, true)
                      showToast({
                        tone: 'success',
                        title: `Joined "${inv.squadName}"`,
                        description: 'Check My Squads to track team progress.',
                      })
                    }}
                  >
                    Accept &amp; Join
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ))}

      {/* Squad Detail Modal */}
      <Modal
        open={Boolean(activeSquad)}
        onClose={() => setActiveSquadId(null)}
        title={activeSquad?.name ?? 'Squad Details'}
        description={activeSquad?.description}
        size="lg"
      >
        {activeSquad && (() => {
          const members = getMembersWithUser(activeSquad)
          const teamXp = getTeamWeeklyXp(activeSquad)
          const pct = Math.min(100, Math.round((teamXp / activeSquad.weeklyGoalXp) * 100))

          return (
            <div className="space-y-5">
              {/* Weekly Goal Card */}
              <div className="rounded-[14px] border border-border-subtle bg-void/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-primary">
                    <Target className="h-4 w-4 text-accent-secondary" />
                    Weekly Team Goal
                  </span>
                  <span className="font-mono text-xs text-accent-mint">
                    {formatNumber(teamXp)} / {formatNumber(activeSquad.weeklyGoalXp)} XP ({pct}%)
                  </span>
                </div>
                <ProgressBar value={pct} tone={pct >= 100 ? 'mint' : 'secondary'} size="md" />

                {activeSquad.isJoined && (
                  <form onSubmit={handleUpdateGoal} className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="number"
                      min={200}
                      step={100}
                      value={goalDraft}
                      onChange={(e) => setGoalDraft(e.target.value)}
                      aria-label="Weekly XP goal"
                      className="h-8 w-28 rounded-[8px] border border-border-default bg-surface px-2.5 font-mono text-xs text-text-primary focus:outline-none"
                    />
                    <Button type="submit" variant="outline" size="sm">
                      Update Goal
                    </Button>
                  </form>
                )}
              </div>

              {/* Members & Contribution */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-text-primary">
                  Members &amp; Weekly Contributions ({members.length})
                </h3>
                <div className="space-y-2">
                  {members.map((member) => {
                    const share = teamXp > 0 ? Math.round((member.weeklyXpContribution / teamXp) * 100) : 0
                    return (
                      <div
                        key={member.id}
                        className="rounded-[12px] border border-border-subtle bg-void/40 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <QuestAvatar
                              name={member.name}
                              avatarId={member.avatarId}
                              tone={member.tone}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-text-primary truncate">
                                  {member.name}
                                </span>
                                <Badge tone={member.role === 'Leader' ? 'amber' : 'neutral'} size="sm">
                                  {member.role}
                                </Badge>
                                {member.isDemoAccount && (
                                  <span className="text-[10px] text-text-tertiary">(Demo)</span>
                                )}
                              </div>
                              <p className="text-[11px] text-text-tertiary truncate">
                                {member.college} · {member.handle}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-semibold text-accent-primary shrink-0 inline-flex items-center gap-1">
                            <Zap className="h-3 w-3" />
                            {formatNumber(member.weeklyXpContribution)} XP
                          </span>
                        </div>
                        <ProgressBar value={share} tone={member.isCurrentUser ? 'primary' : 'secondary'} size="sm" />
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Discussion / Activity Feed */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary inline-flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4 text-accent-primary" />
                  Squad Discussion &amp; Activity
                </h3>
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {activeSquad.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        'rounded-[11px] border px-3.5 py-2.5 text-xs',
                        msg.kind === 'milestone'
                          ? 'border-accent-mint/25 bg-accent-mint-soft/30'
                          : 'border-border-subtle bg-void/45',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-text-primary">{msg.authorName}</span>
                        <span className="font-mono text-[10px] text-text-tertiary">
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>
                      <p className="text-text-secondary leading-relaxed">{msg.text}</p>
                    </div>
                  ))}
                </div>

                {activeSquad.isJoined && (
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Share a quick goal check-in or tip..."
                      className="h-9 flex-1 rounded-[10px] border border-border-default bg-void/70 px-3 text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent-primary/60"
                    />
                    <Button type="submit" size="sm" variant="primary" leftIcon={<Send className="h-3.5 w-3.5" />}>
                      Send
                    </Button>
                  </form>
                )}
              </div>
            </div>
          )
        })()}
      </Modal>

      {/* Create Squad Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a Study Squad"
        description="Start a collaborative circle with a shared weekly XP target."
        size="md"
      >
        <form onSubmit={handleCreateSquad} className="space-y-4">
          <label className="block space-y-1 text-xs text-text-secondary">
            <span>Squad Name</span>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Graph Theory Sprinters"
              className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
            />
          </label>

          <label className="block space-y-1 text-xs text-text-secondary">
            <span>Description</span>
            <textarea
              required
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="What is your squad focusing on this week?"
              className="w-full rounded-[10px] border border-border-default bg-void/70 px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-xs text-text-secondary block">Subject Interests</span>
            <div className="flex flex-wrap gap-1.5">
              {ARENA_SUBJECTS.map((sub) => {
                const active = newSubjects.includes(sub.id)
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleToggleNewSubject(sub.id)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-xs cursor-pointer',
                      active
                        ? 'border-accent-primary/55 bg-accent-primary-soft text-text-primary'
                        : 'border-border-subtle bg-void/50 text-text-tertiary',
                    )}
                  >
                    {sub.shortName}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Squad Crest</span>
              <select
                value={newAvatarId}
                onChange={(e) => setNewAvatarId(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
              >
                {AVATAR_CATALOG.map((av) => (
                  <option key={av.id} value={av.id}>
                    {av.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Weekly Goal (XP)</span>
              <input
                type="number"
                min={200}
                step={100}
                value={newGoalXp}
                onChange={(e) => setNewGoalXp(Number(e.target.value))}
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 font-mono text-sm text-text-primary focus:outline-none"
              />
            </label>
          </div>

          <CardHeader title="" className="hidden" />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Create Squad
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  )
}
