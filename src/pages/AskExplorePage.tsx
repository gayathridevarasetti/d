import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Code2,
  HelpCircle,
  MessageSquare,
  MessageSquarePlus,
  Send,
  Sparkles,
  ThumbsUp,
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
  CardHeader,
  EmptyState,
  PageHeader,
  SearchInput,
  Tabs,
  useToast,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import type { DoubtItem } from '@/types/app'

type AskExploreTab = 'ask' | 'solutions' | 'solve' | 'mine'
type FeedFilter = 'for-you' | 'unanswered' | 'trending' | 'subject' | 'topic'

const FEED_FILTERS: { value: FeedFilter; label: string }[] = [
  { value: 'for-you', label: 'For You' },
  { value: 'unanswered', label: 'Unanswered' },
  { value: 'trending', label: 'Trending' },
  { value: 'subject', label: 'Subject-wise' },
  { value: 'topic', label: 'Topic-wise' },
]

export function AskExplorePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { showToast } = useToast()
  const { state, submitDoubtChecked, toggleHelpfulAnswer, toggleSavedAnswer } = useAppState()

  const parseTab = (raw: string | null): AskExploreTab => {
    if (raw === 'solutions' || raw === 'solve' || raw === 'mine' || raw === 'ask') return raw
    return 'ask'
  }

  const [tab, setTab] = useState<AskExploreTab>(() => parseTab(searchParams.get('tab')))
  const [search, setSearch] = useState('')

  // Ask form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [codeSnippet, setCodeSnippet] = useState('')
  const [subjectId, setSubjectId] = useState('dsa')
  const [topicId, setTopicId] = useState('arrays')

  // Explore Solutions filters
  const [solSubjectFilter, setSolSubjectFilter] = useState<string>('all')
  const [solTopicFilter, setSolTopicFilter] = useState<string>('all')

  // Solve Others' Doubts filters
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('for-you')
  const [feedSubjectFilter, setFeedSubjectFilter] = useState<string>('dsa')
  const [feedTopicFilter, setFeedTopicFilter] = useState<string>('arrays')

  // Shared Discussion Modal
  const [activeDoubtId, setActiveDoubtId] = useState<string | null>(null)
  const [isSubmittingQuestion, setIsSubmittingQuestion] = useState(false)

  useEffect(() => {
    const nextTab = parseTab(searchParams.get('tab'))
    if (nextTab !== tab) setTab(nextTab)
  }, [searchParams, tab])

  const handleTabChange = (next: AskExploreTab) => {
    setTab(next)
    setSearchParams({ tab: next }, { replace: true })
  }

  const selectedAskSubject =
    ARENA_SUBJECTS.find((s) => s.id === subjectId) ?? ARENA_SUBJECTS[0]

  const allTopics = useMemo(
    () => ARENA_SUBJECTS.flatMap((s) => s.topics.map((t) => ({ ...t, subjectName: s.name }))),
    [],
  )

  const solAvailableTopics = useMemo(() => {
    if (solSubjectFilter === 'all') return allTopics
    const sub = ARENA_SUBJECTS.find((s) => s.id === solSubjectFilter)
    return sub ? sub.topics.map((t) => ({ ...t, subjectName: sub.name })) : []
  }, [solSubjectFilter, allTopics])

  const myDoubts = useMemo(
    () => state.doubts.filter((d) => d.isCurrentUser),
    [state.doubts],
  )

  const peerDoubts = useMemo(
    () => state.doubts.filter((d) => !d.isCurrentUser),
    [state.doubts],
  )

  const activeDoubt: DoubtItem | null = activeDoubtId
    ? state.doubts.find((d) => d.id === activeDoubtId) ?? null
    : null

  // Duplicate preview check on the Ask form
  const duplicateMatch = useMemo(() => {
    const normalized = title.trim().toLowerCase()
    if (!normalized) return undefined
    return myDoubts.find(
      (d) =>
        d.subjectId === subjectId &&
        d.topicId === topicId &&
        d.title.trim().toLowerCase() === normalized,
    )
  }, [myDoubts, subjectId, topicId, title])

  const solutionsList = useMemo(() => {
    const q = search.trim().toLowerCase()
    const base = [...myDoubts, ...peerDoubts].filter((d) => {
      if (solSubjectFilter !== 'all' && d.subjectId !== solSubjectFilter) return false
      if (solTopicFilter !== 'all' && d.topicId !== solTopicFilter) return false
      return true
    })
    if (!q) return base
    return base.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.subjectName.toLowerCase().includes(q) ||
        d.topicName.toLowerCase().includes(q),
    )
  }, [myDoubts, peerDoubts, solSubjectFilter, solTopicFilter, search])

  // Strictly other students' doubts only!
  const solveFeedList = useMemo(() => {
    const q = search.trim().toLowerCase()
    let list = [...peerDoubts]

    if (feedFilter === 'for-you') {
      list.sort((a, b) => {
        const aBoost = state.profile.selectedSubjects.includes(a.subjectId) ? 100 : 0
        const bBoost = state.profile.selectedSubjects.includes(b.subjectId) ? 100 : 0
        return bBoost + b.trendingScore - (aBoost + a.trendingScore)
      })
    } else if (feedFilter === 'unanswered') {
      list = list.filter((d) => d.answers.length === 0)
    } else if (feedFilter === 'trending') {
      list.sort(
        (a, b) => b.trendingScore + b.answers.length * 6 - (a.trendingScore + a.answers.length * 6),
      )
    } else if (feedFilter === 'subject') {
      list = list.filter((d) => d.subjectId === feedSubjectFilter)
    } else if (feedFilter === 'topic') {
      list = list.filter((d) => d.topicId === feedTopicFilter)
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
    peerDoubts,
    feedFilter,
    feedSubjectFilter,
    feedTopicFilter,
    search,
    state.profile.selectedSubjects,
  ])

  // Aggregate tracking stats for My Questions
  const myStats = useMemo(() => {
    const peerResponses = myDoubts.reduce(
      (sum, d) => sum + d.answers.filter((a) => !a.isCurrentUser).length,
      0,
    )
    const followUps = myDoubts.reduce(
      (sum, d) => sum + d.followUps.filter((f) => f.role === 'student').length,
      0,
    )
    const helpfulReceived = myDoubts.reduce(
      (sum, d) => sum + d.answers.reduce((s, a) => s + a.helpfulCount, 0),
      0,
    )
    return { peerResponses, followUps, helpfulReceived }
  }, [myDoubts])

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !description.trim() || isSubmittingQuestion) return

    const sub = ARENA_SUBJECTS.find((s) => s.id === subjectId) ?? ARENA_SUBJECTS[0]
    const top = sub.topics.find((t) => t.id === topicId) ?? sub.topics[0]

    setIsSubmittingQuestion(true)
    try {
      const res = await submitDoubtChecked({
        title,
        description,
        codeSnippet,
        subjectId: sub.id,
        subjectName: sub.name,
        topicId: top.id,
        topicName: top.name,
        tags: [sub.id, top.id],
      })

      if (res.isDuplicate) {
        showToast({
          tone: 'warning',
          title: 'Already posted',
          description: 'Opened your existing question thread to prevent duplicate records.',
        })
        setActiveDoubtId(res.doubt.id)
        return
      }

      setTitle('')
      setDescription('')
      setCodeSnippet('')
      handleTabChange('solutions')
      setActiveDoubtId(res.doubt.id)

      showToast({
        tone: 'xp',
        title: `Question posted (+${res.xpAwarded} XP)`,
        description: 'Demo instant explanation ready and synced to Community & My Questions.',
      })
    } catch (err) {
      showToast({
        tone: 'warning',
        title: 'Could not submit question',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    } finally {
      setIsSubmittingQuestion(false)
    }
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
            <Badge tone="secondary" dot size="sm">
              Doubts &amp; Perspectives
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              Synced with Community &amp; Arena
            </Badge>
          </>
        }
        title="Ask & Explore"
        description="Get structured demo instant explanations right away, compare community approaches side by side, and track every question you ask — all powered by the same shared Community feed."
        actions={
          <Button
            variant="secondary"
            size="sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => navigate('/community')}
          >
            Open Community
          </Button>
        }
      />

      {/* Primary Section Navigation */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          options={[
            { value: 'ask', label: 'Ask a Question', icon: <MessageSquarePlus className="h-3.5 w-3.5" /> },
            {
              value: 'solutions',
              label: 'Explore Solutions',
              icon: <Sparkles className="h-3.5 w-3.5" />,
              badge: state.doubts.length,
            },
            {
              value: 'solve',
              label: "Solve Others' Doubts",
              icon: <Users className="h-3.5 w-3.5" />,
              badge: peerDoubts.length,
            },
            {
              value: 'mine',
              label: 'My Questions',
              icon: <HelpCircle className="h-3.5 w-3.5" />,
              badge: myDoubts.length,
            },
          ]}
          value={tab}
          onChange={handleTabChange}
          variant="pill"
          ariaLabel="Ask and Explore sections"
        />

        {(tab === 'solutions' || tab === 'solve') && (
          <SearchInput
            value={search}
            onValueChange={setSearch}
            placeholder="Search questions, subjects, or topics..."
            containerClassName="lg:max-w-xs"
            size="sm"
          />
        )}
      </div>

      {/* 1. ASK A QUESTION */}
      {tab === 'ask' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card variant="default" padding="lg" className="lg:col-span-8">
            <CardHeader
              title="Ask a New Doubt"
              subtitle="Posts immediately to My Questions and Community while generating a local demo mock explanation."
            />

            <form onSubmit={handleSubmitQuestion} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-text-secondary">
                  <span>Subject</span>
                  <select
                    value={subjectId}
                    onChange={(e) => {
                      const next = ARENA_SUBJECTS.find((s) => s.id === e.target.value)
                      setSubjectId(e.target.value)
                      if (next?.topics[0]) setTopicId(next.topics[0].id)
                    }}
                    className="h-10 w-full rounded-[11px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
                  >
                    {ARENA_SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 text-xs font-medium text-text-secondary">
                  <span>Topic</span>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="h-10 w-full rounded-[11px] border border-border-default bg-void/70 px-3 text-sm text-text-primary focus:outline-none focus:border-accent-primary/60"
                  >
                    {selectedAskSubject.topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-medium text-text-secondary">
                <span>Question title</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Why does Dijkstra fail with negative edge weights?"
                  className="h-10 w-full rounded-[11px] border border-border-default bg-void/70 px-3.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent-primary/60"
                />
              </label>

              {duplicateMatch && (
                <div className="rounded-[11px] border border-accent-amber/35 bg-accent-amber-soft/45 px-3.5 py-2.5 text-xs text-text-primary flex flex-wrap items-center justify-between gap-2">
                  <span>You already posted this exact question in {duplicateMatch.topicName}.</span>
                  <button
                    type="button"
                    onClick={() => setActiveDoubtId(duplicateMatch.id)}
                    className="font-semibold text-accent-amber hover:underline cursor-pointer"
                  >
                    Open existing thread →
                  </button>
                </div>
              )}

              <label className="block space-y-1.5 text-xs font-medium text-text-secondary">
                <span>Detailed doubt description</span>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share what you tried, where your intuition stalled, or which edge case feels confusing..."
                  className="w-full rounded-[11px] border border-border-default bg-void/70 px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent-primary/60"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <Code2 className="h-3.5 w-3.5 text-accent-secondary" />
                  Optional code or text snippet
                </span>
                <textarea
                  rows={3}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  placeholder="Paste pseudocode, SQL, or an example input array (optional)..."
                  className="w-full rounded-[11px] border border-border-subtle bg-void/85 px-3.5 py-2.5 font-mono text-xs text-[#c4bcff] placeholder:text-text-tertiary focus:outline-none focus:border-accent-secondary/60"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
                <span className="text-[11px] text-text-tertiary">
                  Frontend demo: generates a local mock explanation (no external AI API connected).
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmittingQuestion}
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  {duplicateMatch ? 'Open Existing Thread' : 'Submit Question (+15 XP)'}
                </Button>
              </div>
            </form>
          </Card>

          <Card variant="accent" padding="lg" className="lg:col-span-4 space-y-4 h-fit">
            <Badge tone="secondary" size="sm" dot>
              How it works
            </Badge>
            <h3 className="text-base font-semibold text-text-primary">
              One doubt, two separate views
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm text-text-secondary leading-relaxed">
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent-secondary" />
                <span>
                  <strong className="text-text-primary">Instant Explanation (Demo Mock):</strong>{' '}
                  Structured intuition immediately available — never waits on replies.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-accent-primary" />
                <span>
                  <strong className="text-text-primary">Community Peer Answers:</strong> Alternative
                  approaches shared by other students, synced straight with Community.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-mint" />
                <span>
                  <strong className="text-text-primary">Zero duplicate clutter:</strong> Identical
                  submissions link back to your existing thread without double XP.
                </span>
              </li>
            </ul>
            <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
              <span className="text-text-tertiary">Questions asked by you</span>
              <span className="font-mono font-semibold text-text-primary">{myDoubts.length}</span>
            </div>
          </Card>
        </div>
      )}

      {/* 2. EXPLORE SOLUTIONS */}
      {tab === 'solutions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={solSubjectFilter}
              onChange={(e) => {
                setSolSubjectFilter(e.target.value)
                setSolTopicFilter('all')
              }}
              aria-label="Filter solutions by subject"
              className="h-9 rounded-full border border-border-default bg-surface-elevated px-3.5 text-xs text-text-primary focus:outline-none"
            >
              <option value="all">All Subjects</option>
              {ARENA_SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={solTopicFilter}
              onChange={(e) => setSolTopicFilter(e.target.value)}
              aria-label="Filter solutions by topic"
              className="h-9 rounded-full border border-border-default bg-surface-elevated px-3.5 text-xs text-text-primary focus:outline-none"
            >
              <option value="all">All Topics</option>
              {solAvailableTopics.map((t) => (
                <option key={`${t.subjectId}-${t.id}`} value={t.id}>
                  {solSubjectFilter === 'all' ? `${t.subjectName} · ${t.name}` : t.name}
                </option>
              ))}
            </select>

            {(solSubjectFilter !== 'all' || solTopicFilter !== 'all' || search) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSolSubjectFilter('all')
                  setSolTopicFilter('all')
                  setSearch('')
                }}
              >
                Reset filters
              </Button>
            )}
          </div>

          {solutionsList.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5 text-accent-secondary" />}
              title="No solutions match these filters"
              description="Try broadening the subject/topic filters or submit a new question."
              action={
                <Button variant="primary" size="sm" onClick={() => handleTabChange('ask')}>
                  Ask a Question
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {solutionsList.map((doubt) => {
                const topPeerAnswer = doubt.answers[0]
                const isSavedTop =
                  topPeerAnswer && state.savedAnswerIds.includes(topPeerAnswer.id)
                const isHelpfulTop =
                  topPeerAnswer && state.helpfulAnswerIds.includes(topPeerAnswer.id)

                return (
                  <Card
                    key={doubt.id}
                    variant="default"
                    padding="md"
                    className={cn(
                      'space-y-4',
                      doubt.isCurrentUser && 'border-accent-primary/35',
                    )}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {doubt.isCurrentUser && (
                            <Badge tone="primary" size="sm" dot>
                              My Question
                            </Badge>
                          )}
                          <Badge tone="secondary" size="sm">
                            {doubt.subjectName}
                          </Badge>
                          <Badge tone="neutral" variant="outline" size="sm">
                            {doubt.topicName}
                          </Badge>
                          {doubt.codeSnippet && (
                            <Badge tone="neutral" size="sm" icon={<Code2 className="h-3 w-3" />}>
                              Snippet
                            </Badge>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-text-primary leading-snug">
                          {doubt.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                          {doubt.description}
                        </p>
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        className="shrink-0 self-start"
                        onClick={() => setActiveDoubtId(doubt.id)}
                      >
                        Open Thread
                      </Button>
                    </div>

                    {/* Side-by-side separation: Demo Instant Explanation vs Peer Answer */}
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                      <div className="rounded-[12px] border border-accent-secondary/25 bg-accent-secondary-soft/35 p-3.5 space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent-secondary">
                          <Sparkles className="h-3 w-3" />
                          Instant Explanation (Demo Mock)
                        </span>
                        <p className="text-xs text-text-secondary leading-relaxed">
                          {doubt.instantExplanation.summary}
                        </p>
                      </div>

                      <div className="rounded-[12px] border border-border-subtle bg-void/50 p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent-mint">
                            <Users className="h-3 w-3" />
                            Peer Answers ({doubt.answers.length})
                          </span>
                          {topPeerAnswer && (
                            <span className="text-[10px] font-mono text-text-tertiary">
                              {topPeerAnswer.approachLabel}
                            </span>
                          )}
                        </div>
                        {topPeerAnswer ? (
                          <>
                            <p className="text-xs text-text-secondary leading-relaxed line-clamp-2">
                              {topPeerAnswer.content}
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleHelpfulAnswer(doubt.id, topPeerAnswer.id)}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium cursor-pointer',
                                  isHelpfulTop
                                    ? 'border-accent-mint/45 bg-accent-mint-soft text-accent-mint'
                                    : 'border-border-subtle bg-surface text-text-tertiary hover:text-text-primary',
                                )}
                              >
                                <ThumbsUp className="h-2.5 w-2.5" />
                                {topPeerAnswer.helpfulCount}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSavedAnswer(topPeerAnswer.id)}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium cursor-pointer',
                                  isSavedTop
                                    ? 'border-accent-amber/45 bg-accent-amber-soft text-accent-amber'
                                    : 'border-border-subtle bg-surface text-text-tertiary hover:text-text-primary',
                                )}
                              >
                                <Bookmark className={cn('h-2.5 w-2.5', isSavedTop && 'fill-current')} />
                                {isSavedTop ? 'Saved' : 'Save'}
                              </button>
                            </div>
                          </>
                        ) : (
                          <p className="text-xs text-text-tertiary">
                            Waiting for community perspectives. Open thread to add a follow-up or
                            share an approach.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle text-xs text-text-tertiary">
                      <div className="flex items-center gap-2">
                        <QuestAvatar
                          name={doubt.isCurrentUser ? state.profile.displayName : doubt.authorName}
                          avatarId={doubt.isCurrentUser ? state.selectedAvatarId : doubt.authorAvatarId}
                          tone={doubt.authorTone}
                          size="xs"
                        />
                        <span>
                          {doubt.isCurrentUser ? state.profile.displayName : doubt.authorName}
                        </span>
                        <span>·</span>
                        <span className="font-mono text-[11px]">
                          {formatRelativeTime(doubt.createdAt)}
                        </span>
                      </div>
                      <span className="font-mono text-[11px]">
                        {doubt.followUps.filter((f) => f.role === 'student').length} follow-up(s)
                      </span>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. SOLVE OTHERS' DOUBTS (NEVER shows current user's own doubts!) */}
      {tab === 'solve' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {FEED_FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFeedFilter(item.value)}
                className={cn(
                  'h-8 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer',
                  feedFilter === item.value
                    ? 'border-accent-primary/55 bg-accent-primary-soft text-text-primary'
                    : 'border-border-subtle bg-surface text-text-secondary hover:bg-surface-elevated hover:text-text-primary',
                )}
              >
                {item.label}
              </button>
            ))}

            {feedFilter === 'subject' && (
              <select
                value={feedSubjectFilter}
                onChange={(e) => setFeedSubjectFilter(e.target.value)}
                aria-label="Filter peer doubts by subject"
                className="h-8 rounded-full border border-border-default bg-surface-elevated px-3 text-xs text-text-primary focus:outline-none"
              >
                {ARENA_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            {feedFilter === 'topic' && (
              <select
                value={feedTopicFilter}
                onChange={(e) => setFeedTopicFilter(e.target.value)}
                aria-label="Filter peer doubts by topic"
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

          {solveFeedList.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5 text-accent-mint" />}
              title="No peer doubts match this filter"
              description="Your own questions live under My Questions. Try another filter to help fellow students."
              action={
                <Button variant="secondary" size="sm" onClick={() => setFeedFilter('for-you')}>
                  Show For You
                </Button>
              }
            />
          ) : (
            <div className="space-y-3.5">
              {solveFeedList.map((doubt) => {
                const alreadyAnswered = doubt.answers.some((a) => a.isCurrentUser)
                return (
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
                          {alreadyAnswered ? (
                            <Badge tone="mint" size="sm" icon={<CheckCircle2 className="h-3 w-3" />}>
                              Answered by you
                            </Badge>
                          ) : doubt.answers.length === 0 ? (
                            <Badge tone="amber" size="sm" dot>
                              Needs answer
                            </Badge>
                          ) : null}
                        </div>
                        <h3 className="text-base font-semibold text-text-primary leading-snug">
                          {doubt.title}
                        </h3>
                        <p className="text-sm text-text-secondary leading-relaxed">
                          {doubt.description}
                        </p>
                      </div>

                      <Button
                        variant={alreadyAnswered ? 'secondary' : 'primary'}
                        size="sm"
                        className="shrink-0 self-start"
                        onClick={() => setActiveDoubtId(doubt.id)}
                      >
                        {alreadyAnswered ? 'View Thread' : 'Answer (+25 XP)'}
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <QuestAvatar
                          name={doubt.authorName}
                          avatarId={doubt.authorAvatarId}
                          tone={doubt.authorTone}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-text-primary truncate">
                            {doubt.authorName}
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
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. MY QUESTIONS */}
      {tab === 'mine' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card variant="default" padding="sm">
              <p className="text-[11px] text-text-tertiary">Submitted Questions</p>
              <p className="mt-1 font-display text-2xl font-bold text-text-primary font-tabular">
                {myDoubts.length}
              </p>
            </Card>
            <Card variant="default" padding="sm">
              <p className="text-[11px] text-text-tertiary">Peer Responses</p>
              <p className="mt-1 font-display text-2xl font-bold text-accent-secondary font-tabular">
                {myStats.peerResponses}
              </p>
            </Card>
            <Card variant="default" padding="sm">
              <p className="text-[11px] text-text-tertiary">Follow-up Messages</p>
              <p className="mt-1 font-display text-2xl font-bold text-accent-primary font-tabular">
                {myStats.followUps}
              </p>
            </Card>
            <Card variant="default" padding="sm">
              <p className="text-[11px] text-text-tertiary">Helpful Votes Received</p>
              <p className="mt-1 font-display text-2xl font-bold text-accent-mint font-tabular">
                {myStats.helpfulReceived}
              </p>
            </Card>
          </div>

          {myDoubts.length === 0 ? (
            <EmptyState
              icon={<HelpCircle className="h-5 w-5 text-accent-primary" />}
              title="You haven’t asked a question yet"
              description="Submit a doubt right here or directly after completing any Learning Arena module to track explanations and peer answers."
              action={
                <Button variant="primary" size="sm" onClick={() => handleTabChange('ask')}>
                  Ask Your First Question
                </Button>
              }
            />
          ) : (
            <div className="space-y-3.5">
              {myDoubts.map((doubt) => {
                const peerCount = doubt.answers.filter((a) => !a.isCurrentUser).length
                const followUpCount = doubt.followUps.filter((f) => f.role === 'student').length
                const helpfulSum = doubt.answers.reduce((s, a) => s + a.helpfulCount, 0)

                return (
                  <Card key={doubt.id} variant="interactive" padding="md" onClick={() => setActiveDoubtId(doubt.id)}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="primary" size="sm">
                            {doubt.subjectName}
                          </Badge>
                          <Badge tone="neutral" variant="outline" size="sm">
                            {doubt.topicName}
                          </Badge>
                          {doubt.levelTitle && (
                            <Badge tone="secondary" size="sm">
                              From {doubt.levelTitle}
                            </Badge>
                          )}
                          {doubt.codeSnippet && (
                            <Badge tone="neutral" size="sm" icon={<Code2 className="h-3 w-3" />}>
                              Code
                            </Badge>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-text-primary leading-snug">
                          {doubt.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-text-secondary line-clamp-2 leading-relaxed">
                          {doubt.description}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-text-tertiary shrink-0">
                        {formatRelativeTime(doubt.createdAt)}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle text-xs">
                      <div className="flex flex-wrap items-center gap-4 text-text-secondary font-mono">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-accent-secondary" />
                          {peerCount} peer
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5 text-accent-primary" />
                          {followUpCount} follow-up
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="h-3.5 w-3.5 text-accent-mint" />
                          {helpfulSum} helpful
                        </span>
                      </div>
                      <span className="font-medium text-accent-primary">Open Discussion →</span>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Shared Discussion Modal */}
      <DoubtDiscussionModal doubt={activeDoubt} onClose={() => setActiveDoubtId(null)} />
    </motion.div>
  )
}
