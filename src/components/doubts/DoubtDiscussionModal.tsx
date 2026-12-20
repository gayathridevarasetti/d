import { useState } from 'react'
import { Bookmark, Send, Sparkles, ThumbsUp } from 'lucide-react'
import { formatRelativeTime } from '@/config/constants'
import { useAppState } from '@/context/AppStateContext'
import { QuestAvatar } from '@/components/avatars/QuestAvatar'
import { Badge, Button, Modal, useToast } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { DoubtItem } from '@/types/app'

export interface DoubtDiscussionModalProps {
  doubt: DoubtItem | null
  onClose: () => void
}

/**
 * Shared discussion thread modal reused by both Community and Ask & Explore.
 * Clearly separates the Demo Instant Explanation from Community Peer Answers.
 */
export function DoubtDiscussionModal({ doubt, onClose }: DoubtDiscussionModalProps) {
  const { showToast } = useToast()
  const {
    state,
    addFollowUp,
    submitCommunityAnswerChecked,
    toggleHelpfulAnswer,
    toggleSavedAnswer,
  } = useAppState()

  const [followUpInput, setFollowUpInput] = useState('')
  const [answerApproach, setAnswerApproach] = useState('Intuition First')
  const [answerInput, setAnswerInput] = useState('')
  const [isSendingFollowUp, setIsSendingFollowUp] = useState(false)
  const [isPostingAnswer, setIsPostingAnswer] = useState(false)

  const alreadyAnsweredByUser = Boolean(doubt?.answers.some((a) => a.isCurrentUser))
  const canEarnAnswerXp = Boolean(doubt && !doubt.isCurrentUser && !alreadyAnsweredByUser)

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!doubt || !followUpInput.trim() || isSendingFollowUp) return
    setIsSendingFollowUp(true)
    try {
      await addFollowUp(doubt.id, followUpInput)
      setFollowUpInput('')
    } catch (err) {
      showToast({
        tone: 'warning',
        title: 'Follow-up failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    } finally {
      setIsSendingFollowUp(false)
    }
  }

  const handleAddAnswer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!doubt || !answerInput.trim() || isPostingAnswer) return
    setIsPostingAnswer(true)
    try {
      const res = await submitCommunityAnswerChecked({
        doubtId: doubt.id,
        approachLabel: answerApproach,
        content: answerInput,
      })
      setAnswerInput('')
      showToast({
        tone: res.xpAwarded > 0 ? 'xp' : 'success',
        title:
          res.xpAwarded > 0
            ? `Answer published (+${res.xpAwarded} XP)`
            : 'Response added to thread',
        description:
          res.xpAwarded > 0
            ? 'Synced across Ask & Explore and Community!'
            : doubt.isCurrentUser
              ? 'Added note to your own doubt (XP applies to peer doubts).'
              : 'XP already awarded once for answering this doubt.',
      })
    } catch (err) {
      showToast({
        tone: 'warning',
        title: 'Could not publish answer',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    } finally {
      setIsPostingAnswer(false)
    }
  }

  return (
    <Modal
      open={Boolean(doubt)}
      onClose={onClose}
      title={doubt?.title ?? 'Doubt Discussion'}
      description={doubt ? `${doubt.subjectName} · ${doubt.topicName}` : undefined}
      size="lg"
    >
      {doubt && (
        <div className="space-y-5">
          {/* Question header & optional snippet */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <QuestAvatar
                  name={doubt.isCurrentUser ? state.profile.displayName : doubt.authorName}
                  avatarId={doubt.isCurrentUser ? state.selectedAvatarId : doubt.authorAvatarId}
                  tone={doubt.authorTone}
                  size="sm"
                />
                <div>
                  <p className="text-xs font-semibold text-text-primary">
                    {doubt.isCurrentUser ? state.profile.displayName : doubt.authorName}
                  </p>
                  <p className="text-[11px] text-text-tertiary">
                    {doubt.authorCollege} · {formatRelativeTime(doubt.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {doubt.isCurrentUser && (
                  <Badge tone="primary" size="sm" dot>
                    Your Question
                  </Badge>
                )}
                {doubt.levelTitle && (
                  <Badge tone="secondary" size="sm">
                    From {doubt.levelTitle}
                  </Badge>
                )}
              </div>
            </div>

            <p className="text-sm text-text-secondary leading-relaxed">{doubt.description}</p>

            {doubt.codeSnippet && (
              <pre className="overflow-x-auto rounded-[12px] border border-border-subtle bg-void/85 p-3.5 font-mono text-xs text-[#c4bcff] leading-relaxed">
                <code>{doubt.codeSnippet}</code>
              </pre>
            )}
          </div>

          {/* Clearly separated Demo Instant Explanation */}
          <div className="rounded-[14px] border border-accent-secondary/35 bg-accent-secondary-soft/40 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-secondary">
                <Sparkles className="h-3.5 w-3.5" />
                {doubt.instantExplanation.sourceLabel}
              </span>
              <Badge tone="neutral" variant="outline" size="sm">
                Separate from peer answers
              </Badge>
            </div>
            <p className="text-sm text-text-primary leading-relaxed">
              {doubt.instantExplanation.summary}
            </p>
            <ul className="space-y-1 text-xs text-text-secondary">
              {doubt.instantExplanation.keyTakeaways.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent-secondary shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-accent-mint pt-0.5">
              Tip: {doubt.instantExplanation.exampleTip}
            </p>

            {/* Follow-up conversation */}
            {doubt.followUps.length > 0 && (
              <div className="space-y-2 pt-2.5 border-t border-accent-secondary/20">
                {doubt.followUps.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      'rounded-[10px] px-3 py-2 text-xs leading-relaxed',
                      msg.role === 'student'
                        ? 'bg-accent-primary-soft/75 text-text-primary ml-4'
                        : 'bg-surface/85 text-text-secondary mr-4',
                    )}
                  >
                    <span className="font-mono text-[10px] text-text-tertiary block mb-0.5">
                      {msg.role === 'student' ? 'Follow-up question' : 'Instant Explanation (Demo Mock)'}
                    </span>
                    {msg.text}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddFollowUp} className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                type="text"
                value={followUpInput}
                onChange={(e) => setFollowUpInput(e.target.value)}
                placeholder="Ask a follow-up question..."
                className="h-9 flex-1 rounded-[10px] border border-border-default bg-void/70 px-3 text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent-secondary/60"
              />
              <Button type="submit" size="sm" variant="cyan" isLoading={isSendingFollowUp}>
                Follow Up
              </Button>
            </form>
          </div>

          {/* Community Peer Answers */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-text-primary">
                Community Peer Answers ({doubt.answers.length})
              </h3>
              <span className="text-[11px] text-text-tertiary">Compare &amp; save useful notes</span>
            </div>

            {doubt.answers.length === 0 ? (
              <p className="rounded-[12px] border border-dashed border-border-default bg-void/40 px-4 py-5 text-center text-xs text-text-tertiary">
                No community answers yet. Share your approach below!
              </p>
            ) : (
              <div className="space-y-3">
                {doubt.answers.map((ans) => {
                  const isHelpful = state.helpfulAnswerIds.includes(ans.id)
                  const isSaved = state.savedAnswerIds.includes(ans.id)
                  return (
                    <div
                      key={ans.id}
                      className="rounded-[12px] border border-border-subtle bg-void/45 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <QuestAvatar
                            name={ans.isCurrentUser ? state.profile.displayName : ans.authorName}
                            avatarId={ans.isCurrentUser ? state.selectedAvatarId : ans.authorAvatarId}
                            tone={ans.authorTone}
                            size="xs"
                          />
                          <span className="text-xs font-semibold text-text-primary">
                            {ans.isCurrentUser ? state.profile.displayName : ans.authorName}
                          </span>
                          <Badge tone="mint" size="sm">
                            {ans.approachLabel}
                          </Badge>
                        </div>
                        <span className="font-mono text-[10px] text-text-tertiary">
                          {formatRelativeTime(ans.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                        {ans.content}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => toggleHelpfulAnswer(doubt.id, ans.id)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                            isHelpful
                              ? 'border-accent-mint/45 bg-accent-mint-soft text-accent-mint'
                              : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary',
                          )}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          Helpful · {ans.helpfulCount}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleSavedAnswer(ans.id)
                            showToast({
                              tone: 'info',
                              title: isSaved ? 'Removed from Saved Notes' : 'Saved to Profile Notes',
                              durationMs: 2000,
                            })
                          }}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                            isSaved
                              ? 'border-accent-amber/45 bg-accent-amber-soft text-accent-amber'
                              : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary',
                          )}
                        >
                          <Bookmark className={cn('h-3 w-3', isSaved && 'fill-current')} />
                          {isSaved ? 'Saved' : 'Save'}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Answer composer */}
          <form
            onSubmit={handleAddAnswer}
            className="space-y-3 rounded-[14px] border border-border-default bg-surface-elevated/60 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-text-primary">
                {canEarnAnswerXp
                  ? 'Contribute Your Approach (+25 XP)'
                  : doubt.isCurrentUser
                    ? 'Add a Note to Your Question'
                    : 'Add Another Approach (XP already claimed)'}
              </label>
              <select
                value={answerApproach}
                onChange={(e) => setAnswerApproach(e.target.value)}
                aria-label="Approach label"
                className="h-7 rounded-md border border-border-default bg-surface px-2 text-[11px] text-text-secondary focus:outline-none"
              >
                <option>Intuition First</option>
                <option>Optimal Approach</option>
                <option>Edge-case Check</option>
                <option>Alternative View</option>
              </select>
            </div>
            <textarea
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              rows={3}
              required
              placeholder="Share a concise explanation, analogy, or alternative method..."
              className="w-full rounded-[10px] border border-border-default bg-void/70 px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent-primary/60"
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isPostingAnswer}
                leftIcon={<Send className="h-3.5 w-3.5" />}
              >
                Post Answer
              </Button>
            </div>
          </form>
        </div>
      )}
    </Modal>
  )
}
