import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  MessageSquare,
  MessageSquarePlus,
  Sparkles,
  Users,
} from 'lucide-react'
import { ARENA_SUBJECTS } from '@/data/arenaData'
import { formatRelativeTime } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import { QuestAvatar } from '@/components/avatars/QuestAvatar'
import { DoubtDiscussionModal } from '@/components/doubts/DoubtDiscussionModal'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  SearchInput,
  Tabs,
  useToast,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import type { DoubtItem } from '@/types/app'

type CommunitySection = 'solutions' | 'solve'
type FeedFilter = 'for-you' | 'unanswered' | 'trending' | 'subject' | 'topic'

const SECTION_TABS = [
  { value: 'solutions', label: 'Explore Solutions', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { value: 'solve', label: "Solve Others' Doubts", icon: <Users className="h-3.5 w-3.5" /> },
] as const

const FEED_FILTERS: { value: FeedFilter; label: string }[] = [
  { value: 'for-you', label: 'For You' },
  { value: 'unanswered', label: 'Unanswered' },
  { value: 'trending', label: 'Trending' },
  { value: 'subject', label: 'Subject-wise' },
  { value: 'topic', label: 'Topic-wise' },
]

export function CommunityPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { showToast } = useToast()
  const { state, submitDoubtChecked } = useAppState()

  const initialTab = searchParams.get('tab') === 'solve' ? 'solve' : 'solutions'
  const [section, setSection] = useState<CommunitySection>(initialTab)
  const [filter, setFilter] = useState<FeedFilter>('for-you')
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('dsa')
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('arrays')
  const [search, setSearch] = useState('')

  // Discussion view state
  const [activeDoubtId, setActiveDoubtId] = useState<string | null>(null)

  // New doubt modal state
  const [askModalOpen, setAskModalOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')
  const [newSubjectId, setNewSubjectId] = useState('dsa')
  const [newTopicId, setNewTopicId] = useState('arrays')
  const [isCreatingDoubt, setIsCreatingDoubt] = useState(false)

  useEffect(() => {
    const paramTab = searchParams.get('tab')
    if (paramTab === 'solve' || paramTab === 'solutions') {
      setSection(paramTab)
    }
  }, [searchParams])

  const handleTabChange = (value: CommunitySection) => {
    setSection(value)
    setSearchParams({ tab: value }, { replace: true })
  }

  const allTopics = useMemo(
    () => ARENA_SUBJECTS.flatMap((s) => s.topics.map((t) => ({ ...t, subjectName: s.name }))),
    [],
  )

  const newDoubtSubject = ARENA_SUBJECTS.find((s) => s.id === newSubjectId) ?? ARENA_SUBJECTS[0]

  const myDoubts = useMemo(
    () => state.doubts.filter((d) => d.isCurrentUser),
    [state.doubts],
  )

  // Explore Solutions shows user's posted doubts first, followed by saved/explored doubts
  const solutionsList = useMemo(() => {
    const q = search.trim().toLowerCase()
    const base = [
      ...myDoubts,
      ...state.doubts.filter((d) => !d.isCurrentUser),
    ]
    if (!q) return base
    return base.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.subjectName.toLowerCase().includes(q) ||
        d.topicName.toLowerCase().includes(q),
    )
  }, [myDoubts, state.doubts, search])

  const feedList = useMemo(() => {
    const q = search.trim().toLowerCase()
    let list = state.doubts.filter((d) => !d.isCurrentUser)

    if (filter === 'for-you') {
      list.sort((a, b) => {
        const aScore = state.profile.selectedSubjects.includes(a.subjectId) ? 100 : 0
        const bScore = state.profile.selectedSubjects.includes(b.subjectId) ? 100 : 0
        return bScore + b.trendingScore - (aScore + a.trendingScore)
      })
    } else if (filter === 'unanswered') {
      list = list.filter((d) => d.answers.length === 0)
    } else if (filter === 'trending') {
      list.sort((a, b) => b.trendingScore + b.answers.length * 6 - (a.trendingScore + a.answers.length * 6))
    } else if (filter === 'subject') {
      list = list.filter((d) => d.subjectId === selectedSubjectFilter)
    } else if (filter === 'topic') {
      list = list.filter((d) => d.topicId === selectedTopicFilter)
    }

    if (!q) return list
    return list.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.subjectName.toLowerCase().includes(q) ||
        d.topicName.toLowerCase().includes(q),
    )
  }, [
    state.doubts,
    state.profile.selectedSubjects,
    filter,
    selectedSubjectFilter,
    selectedTopicFilter,
    search,
  ])

  const activeDoubt: DoubtItem | undefined = activeDoubtId
    ? state.doubts.find((d) => d.id === activeDoubtId)
    : undefined

  const handleCreateDoubt = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newBody.trim() || isCreatingDoubt) return
    const subject = ARENA_SUBJECTS.find((s) => s.id === newSubjectId) ?? ARENA_SUBJECTS[0]
    const topic = subject.topics.find((t) => t.id === newTopicId) ?? subject.topics[0]

    setIsCreatingDoubt(true)
    try {
      const res = await submitDoubtChecked({
        title: newTitle,
        description: newBody,
        subjectId: subject.id,
        subjectName: subject.name,
        topicId: topic.id,
        topicName: topic.name,
        tags: [subject.id, topic.id],
      })

      setNewTitle('')
      setNewBody('')
      setAskModalOpen(false)
      setSection('solutions')
      setActiveDoubtId(res.doubt.id)
      showToast({
        tone: res.isDuplicate ? 'warning' : 'xp',
        title: res.isDuplicate ? 'Duplicate prevented' : `Doubt posted (+${res.xpAwarded} XP)`,
        description: res.isDuplicate
          ? 'Opened your existing matching doubt thread instead.'
          : 'Instant demo explanation generated and added to My Doubts.',
      })
    } catch (err) {
      showToast({
        tone: 'warning',
        title: 'Could not post doubt',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    } finally {
      setIsCreatingDoubt(false)
    }
  }

  const renderAuthorAvatar = (doubt: DoubtItem) => (
    <QuestAvatar
      name={doubt.isCurrentUser ? state.profile.displayName : doubt.authorName}
      avatarId={doubt.isCurrentUser ? state.selectedAvatarId : doubt.authorAvatarId}
      tone={doubt.authorTone}
      size="sm"
    />
  )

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
            <Badge tone="primary" dot size="sm">
              Connected Community
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              {myDoubts.length} posted by you
            </Badge>
          </>
        }
        title="Community"
        description="Compare instant mock explanations with peer approaches, follow up on your Learning Arena doubts, and earn XP by helping fellow students."
        actions={
          <Button
            variant="primary"
            leftIcon={<MessageSquarePlus className="h-4 w-4" />}
            onClick={() => setAskModalOpen(true)}
          >
            Ask a Doubt
          </Button>
        }
      />

      {/* Section tabs + search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          options={SECTION_TABS.map((tab) => ({
            ...tab,
            badge:
            tab.value === 'solutions'
              ? myDoubts.length
              : state.doubts.filter((d) => !d.isCurrentUser).length,
          }))}
          value={section}
          onChange={handleTabChange}
          variant="pill"
          ariaLabel="Community sections"
        />
        <SearchInput
          value={search}
          onValueChange={setSearch}
          placeholder="Search doubts, subjects, or topics..."
          containerClassName="lg:max-w-xs"
          size="sm"
        />
      </div>

      {/* SECTION A: Explore Solutions */}
      {section === 'solutions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                My Doubts &amp; Solution Library
              </h2>
              <p className="text-xs text-text-secondary">
                Instant explanations and community answers are clearly separated so you can compare
                perspectives side by side.
              </p>
            </div>
            <Badge tone="mint" size="sm">
              {state.savedAnswerIds.length} saved answers
            </Badge>
          </div>

          {solutionsList.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5 text-accent-secondary" />}
              title="No matching doubts found"
              description="Ask a doubt from any Learning Arena level or right here to see instant explanations and peer responses."
              action={
                <Button variant="primary" size="sm" onClick={() => setAskModalOpen(true)}>
                  Ask Your First Doubt
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {solutionsList.map((doubt) => (
                <Card
                  key={doubt.id}
                  variant="interactive"
                  padding="md"
                  className={cn(
                    'flex flex-col gap-3.5',
                    doubt.isCurrentUser && 'border-accent-primary/35',
                  )}
                  onClick={() => setActiveDoubtId(doubt.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {doubt.isCurrentUser && (
                        <Badge tone="primary" size="sm" dot>
                          My Doubt
                        </Badge>
                      )}
                      <Badge tone="secondary" size="sm">
                        {doubt.subjectName}
                      </Badge>
                      <Badge tone="neutral" variant="outline" size="sm">
                        {doubt.topicName}
                      </Badge>
                    </div>
                    <span className="font-mono text-[11px] text-text-tertiary shrink-0">
                      {formatRelativeTime(doubt.createdAt)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[15px] font-semibold text-text-primary leading-snug">
                      {doubt.title}
                    </h3>
                    <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
                      {doubt.description}
                    </p>
                  </div>

                  {/* Preview of Instant Explanation */}
                  <div className="rounded-[10px] border border-accent-secondary/20 bg-accent-secondary-soft/30 px-3 py-2 text-xs text-text-secondary line-clamp-2">
                    <span className="font-semibold text-accent-secondary">Instant mock: </span>
                    {doubt.instantExplanation.summary}
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-2 border-t border-border-subtle">
                    <div className="flex items-center gap-2 min-w-0">
                      {renderAuthorAvatar(doubt)}
                      <span className="text-xs font-medium text-text-secondary truncate">
                        {doubt.isCurrentUser ? state.profile.displayName : doubt.authorName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-text-tertiary">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {doubt.answers.length} peer
                      </span>
                      <span className="font-medium text-accent-primary">Open thread →</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION B: Solve Others' Doubts */}
      {section === 'solve' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {FEED_FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={cn(
                  'h-8 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer',
                  filter === item.value
                    ? 'border-accent-primary/55 bg-accent-primary-soft text-text-primary'
                    : 'border-border-subtle bg-surface text-text-secondary hover:bg-surface-elevated hover:text-text-primary',
                )}
              >
                {item.label}
              </button>
            ))}

            {filter === 'subject' && (
              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                aria-label="Filter by subject"
                className="h-8 rounded-full border border-border-default bg-surface-elevated px-3 text-xs text-text-primary focus:outline-none"
              >
                {ARENA_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            {filter === 'topic' && (
              <select
                value={selectedTopicFilter}
                onChange={(e) => setSelectedTopicFilter(e.target.value)}
                aria-label="Filter by topic"
                className="h-8 rounded-full border border-border-default bg-surface-elevated px-3 text-xs text-text-primary focus:outline-none"
              >
                {allTopics.map((t) => (
                  <option key={`${t.subjectId}-${t.id}`} value={t.id}>
                    {t.subjectName} · {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {feedList.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5 text-accent-mint" />}
              title="No doubts match this filter"
              description="Try switching filters or clearing your search query to explore other student questions."
              action={
                <Button variant="secondary" size="sm" onClick={() => setFilter('for-you')}>
                  Show For You Feed
                </Button>
              }
            />
          ) : (
            <div className="space-y-3.5">
              {feedList.map((doubt) => (
                <Card key={doubt.id} variant="default" padding="md" className="space-y-3.5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="secondary" size="sm">
                          {doubt.subjectName}
                        </Badge>
                        <Badge tone="neutral" variant="outline" size="sm">
                          {doubt.topicName}
                        </Badge>
                        {doubt.answers.length === 0 && (
                          <Badge tone="amber" size="sm" dot>
                            Needs answer
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-text-primary leading-snug">
                        {doubt.title}
                      </h3>
                      <p className="text-sm text-text-secondary leading-relaxed">
                        {doubt.description}
                      </p>
                    </div>

                    <Button
                      variant={doubt.answers.length === 0 ? 'primary' : 'secondary'}
                      size="sm"
                      className="shrink-0 self-start"
                      onClick={() => setActiveDoubtId(doubt.id)}
                    >
                      {doubt.answers.length === 0 ? 'Answer (+25 XP)' : 'View & Answer'}
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {renderAuthorAvatar(doubt)}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-text-primary truncate">
                          {doubt.isCurrentUser ? state.profile.displayName : doubt.authorName}
                        </p>
                        <p className="text-[11px] text-text-tertiary truncate">
                          {doubt.authorCollege}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-text-tertiary font-mono">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {doubt.answers.length} answer{doubt.answers.length === 1 ? '' : 's'}
                      </span>
                      <span>{formatRelativeTime(doubt.createdAt)}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Shared Discussion Modal */}
      <DoubtDiscussionModal
        doubt={activeDoubt ?? null}
        onClose={() => setActiveDoubtId(null)}
      />

      {/* Ask New Doubt Modal */}
      <Modal
        open={askModalOpen}
        onClose={() => setAskModalOpen(false)}
        title="Ask a Doubt"
        description="Get an instant frontend mock explanation and open your question to community approaches."
        size="md"
      >
        <form onSubmit={handleCreateDoubt} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Subject</span>
              <select
                value={newSubjectId}
                onChange={(e) => {
                  const next = ARENA_SUBJECTS.find((s) => s.id === e.target.value)
                  setNewSubjectId(e.target.value)
                  if (next?.topics[0]) setNewTopicId(next.topics[0].id)
                }}
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
              >
                {ARENA_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs text-text-secondary">
              <span>Topic</span>
              <select
                value={newTopicId}
                onChange={(e) => setNewTopicId(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none"
              >
                {newDoubtSubject.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-xs text-text-secondary">
            <span>Question title</span>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. How do I pick between DP memoization and tabulation?"
              className="h-10 w-full rounded-[10px] border border-border-default bg-void/70 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent-primary/60"
            />
          </label>

          <label className="block space-y-1 text-xs text-text-secondary">
            <span>Details</span>
            <textarea
              required
              rows={3}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Explain where you got stuck or what intuition you want verified..."
              className="w-full rounded-[10px] border border-border-default bg-void/70 px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent-primary/60"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setAskModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isCreatingDoubt}>
              Submit Doubt (+15 XP)
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  )
}
