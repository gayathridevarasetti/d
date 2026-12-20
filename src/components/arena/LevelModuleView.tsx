import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  XCircle,
  Zap,
} from 'lucide-react'
import { Badge, Button, Card, CardHeader, useToast } from '@/components/ui'
import { useAppState } from '@/context/AppStateContext'
import { cn } from '@/lib/utils'
import type { ArenaLevel, ArenaSubject, ArenaTopic, DoubtItem } from '@/types/app'

export interface LevelModuleViewProps {
  subject: ArenaSubject
  topic: ArenaTopic
  level: ArenaLevel
  nextLevel?: ArenaLevel
  onBackToMap: () => void
  onGoToNextLevel?: () => void
}

export function LevelModuleView({
  subject,
  topic,
  level,
  nextLevel,
  onBackToMap,
  onGoToNextLevel,
}: LevelModuleViewProps) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { completeLevel, submitDoubt, addFollowUp, state } = useAppState()

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({})
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<{
    score: number
    stars: number
    xpAwarded: number
    isFirstClear: boolean
  } | null>(null)

  // Post-module doubt composer state
  const [showDoubtForm, setShowDoubtForm] = useState(false)
  const [doubtTitle, setDoubtTitle] = useState('')
  const [doubtBody, setDoubtBody] = useState('')
  const [submittedDoubtId, setSubmittedDoubtId] = useState<string | null>(null)
  const [followUpText, setFollowUpText] = useState('')

  const activeDoubt: DoubtItem | undefined = submittedDoubtId
    ? state.doubts.find((d) => d.id === submittedDoubtId)
    : undefined

  const allAnswered = level.questions.every((q) => selectedAnswers[q.id] !== undefined)

  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false)
  const [isSubmittingDoubt, setIsSubmittingDoubt] = useState(false)
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState(false)
  const [quizError, setQuizError] = useState<string | null>(null)
  const [doubtError, setDoubtError] = useState<string | null>(null)

  const handleSubmitQuiz = async () => {
    if (!allAnswered || isSubmittingQuiz) return
    setQuizError(null)
    setIsSubmittingQuiz(true)
    const answerIndices = level.questions.map((q) => selectedAnswers[q.id])
    const localScore = level.questions.reduce(
      (sum, q) => sum + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
      0,
    )
    try {
      const outcome = await completeLevel({
        subjectId: subject.id,
        subjectName: subject.name,
        topicId: topic.id,
        topicName: topic.name,
        levelId: level.id,
        levelNumber: level.number,
        levelTitle: level.title,
        score: localScore,
        totalQuestions: level.questions.length,
        xpReward: level.xpReward,
        selectedAnswerIndices: answerIndices,
      })

      setSubmitted(true)
      setResult({
        score: outcome.score,
        stars: outcome.stars,
        xpAwarded: outcome.xpAwarded,
        isFirstClear: outcome.isFirstClear,
      })

      showToast({
        tone: 'xp',
        title: outcome.isFirstClear
          ? `Level ${level.number} cleared!`
          : `Level ${level.number} replayed`,
        description:
          outcome.xpAwarded > 0
            ? `Earned ${outcome.stars} star${outcome.stars === 1 ? '' : 's'} and +${outcome.xpAwarded} XP.`
            : `Scored ${outcome.score}/${level.questions.length}. Best star record preserved.`,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit quiz attempt.'
      setQuizError(msg)
      showToast({ tone: 'warning', title: 'Submission failed', description: msg })
    } finally {
      setIsSubmittingQuiz(false)
    }
  }

  const handleRetry = () => {
    setSelectedAnswers({})
    setSubmitted(false)
    setResult(null)
    setQuizError(null)
  }

  const handleSubmitDoubt = async (event: React.FormEvent) => {
    event.preventDefault()
    const cleanTitle = doubtTitle.trim()
    const cleanBody = doubtBody.trim()
    if (!cleanTitle || !cleanBody || isSubmittingDoubt) return

    setDoubtError(null)
    setIsSubmittingDoubt(true)
    try {
      const created = await submitDoubt({
        title: cleanTitle,
        description: cleanBody,
        subjectId: subject.id,
        subjectName: subject.name,
        topicId: topic.id,
        topicName: topic.name,
        levelTitle: level.title,
        tags: [subject.id, topic.id],
      })

      setSubmittedDoubtId(created.id)
      setDoubtTitle('')
      setDoubtBody('')

      showToast({
        tone: 'success',
        title: 'Doubt saved & explained',
        description: 'Instant demo explanation ready and posted to Community → My Doubts.',
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit doubt.'
      setDoubtError(msg)
      showToast({ tone: 'warning', title: 'Could not post doubt', description: msg })
    } finally {
      setIsSubmittingDoubt(false)
    }
  }

  const handleSendFollowUp = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!activeDoubt || !followUpText.trim() || isSubmittingFollowUp) return
    setIsSubmittingFollowUp(true)
    try {
      await addFollowUp(activeDoubt.id, followUpText)
      setFollowUpText('')
    } catch (err) {
      showToast({
        tone: 'warning',
        title: 'Follow-up failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    } finally {
      setIsSubmittingFollowUp(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 pb-8"
    >
      {/* Top header */}
      <div className="space-y-3 border-b border-border-subtle pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            onClick={onBackToMap}
          >
            Back to {topic.name} Map
          </Button>
          <Badge tone={topic.tone} size="sm">
            {subject.name} · Level {level.number}
          </Badge>
          <Badge tone="primary" size="sm" icon={<Zap className="h-3 w-3" />}>
            +{level.xpReward} XP base
          </Badge>
        </div>

        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-text-primary">
          {level.title}
        </h1>
        <p className="text-sm sm:text-[15px] text-text-secondary max-w-2xl">{level.subtitle}</p>
      </div>

      {/* 1. Brief concept introduction + 2. Simple explanation */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card variant="accent" padding="lg" className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-secondary">
            <BookOpen className="h-4 w-4" /> Concept Introduction
          </div>
          <p className="text-sm sm:text-[15px] text-text-primary leading-relaxed">
            {level.conceptIntro}
          </p>

          {level.codeSnippet && (
            <pre className="overflow-x-auto rounded-[12px] border border-border-subtle bg-void/80 p-4 font-mono text-xs text-[#c4bcff] leading-relaxed">
              <code>{level.codeSnippet}</code>
            </pre>
          )}
        </Card>

        <Card variant="default" padding="lg" className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-mint">
            <Sparkles className="h-4 w-4" /> Simple Explanation
          </div>
          <ul className="space-y-3">
            {level.keyPoints.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-text-secondary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-mint/80" />
                <span className="leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* 3. Interactive Questions & Quiz */}
      <Card variant="default" padding="lg" className="space-y-6">
        <CardHeader
          title="Interactive Check"
          subtitle="Answer every question to unlock your stars, XP, and the next level on the map."
          action={
            <Badge tone="neutral" variant="outline" size="sm">
              {Object.keys(selectedAnswers).length} / {level.questions.length} answered
            </Badge>
          }
          className="mb-0"
        />

        <div className="space-y-5">
          {level.questions.map((question, qIdx) => {
            const chosen = selectedAnswers[question.id]
            const isCorrect = submitted && chosen === question.correctIndex

            return (
              <div
                key={question.id}
                className="rounded-[14px] border border-border-subtle bg-void/45 p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-overlay font-mono text-xs font-semibold text-accent-secondary">
                    {qIdx + 1}
                  </span>
                  <p className="text-sm sm:text-[15px] font-medium text-text-primary leading-relaxed">
                    {question.prompt}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pl-0 sm:pl-9">
                  {question.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx
                    const showCorrect = submitted && optIdx === question.correctIndex
                    const showWrong = submitted && isSelected && optIdx !== question.correctIndex

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({ ...prev, [question.id]: optIdx }))
                        }
                        className={cn(
                          'flex items-center justify-between gap-2.5 rounded-[11px] border px-3.5 py-3 text-left text-sm transition-all cursor-pointer',
                          !submitted && isSelected
                            ? 'border-accent-primary bg-accent-primary-soft text-text-primary'
                            : !submitted
                              ? 'border-border-subtle bg-surface text-text-secondary hover:bg-surface-elevated hover:text-text-primary hover:border-border-default'
                              : showCorrect
                                ? 'border-accent-mint/60 bg-accent-mint-soft text-text-primary'
                                : showWrong
                                  ? 'border-accent-coral/60 bg-accent-coral-soft text-text-primary'
                                  : 'border-border-subtle bg-surface/60 text-text-tertiary',
                        )}
                      >
                        <span className="leading-snug">{opt}</span>
                        {showCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-mint" />}
                        {showWrong && <XCircle className="h-4 w-4 shrink-0 text-accent-coral" />}
                      </button>
                    )
                  })}
                </div>

                {submitted && (
                  <div
                    className={cn(
                      'sm:ml-9 rounded-[10px] border px-3.5 py-2.5 text-xs leading-relaxed',
                      isCorrect
                        ? 'border-accent-mint/25 bg-accent-mint-soft/60 text-text-primary'
                        : 'border-accent-amber/25 bg-accent-amber-soft/60 text-text-primary',
                    )}
                  >
                    <span className="font-semibold">
                      {isCorrect ? 'Spot on: ' : 'Explanation: '}
                    </span>
                    <span className="text-text-secondary">{question.explanation}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Submit / Summary footer */}
        {!submitted ? (
          <div className="space-y-3 pt-2 border-t border-border-subtle">
            {quizError && (
              <div className="rounded-[10px] border border-accent-coral/35 bg-accent-coral-soft px-3 py-2 text-xs text-accent-coral">
                {quizError}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-text-tertiary">
                {allAnswered
                  ? 'Ready to check your answers and unlock progress.'
                  : 'Select one option for each question above.'}
              </span>
              <Button
                variant="primary"
                disabled={!allAnswered}
                isLoading={isSubmittingQuiz}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => void handleSubmitQuiz()}
              >
                Submit &amp; Complete Level
              </Button>
            </div>
          </div>
        ) : (
          result && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-4 rounded-[16px] border border-accent-mint/30 bg-gradient-to-r from-accent-mint/10 via-surface-elevated to-accent-primary/10 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={cn(
                          'h-5 w-5',
                          s <= result.stars
                            ? 'text-accent-amber fill-accent-amber'
                            : 'text-text-disabled',
                        )}
                      />
                    ))}
                  </div>
                  <Badge tone="mint" size="sm">
                    Score {result.score}/{level.questions.length}
                  </Badge>
                  {result.xpAwarded > 0 && (
                    <Badge tone="primary" size="sm">
                      +{result.xpAwarded} XP
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-text-primary font-medium">
                  {nextLevel
                    ? `Level ${nextLevel.number} (${nextLevel.title}) is now unlocked on your map!`
                    : `Congratulations! You reached the final milestone in ${topic.name}.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  onClick={handleRetry}
                >
                  Retry
                </Button>
                <Button variant="outline" size="sm" onClick={onBackToMap}>
                  View Map
                </Button>
                {nextLevel && onGoToNextLevel && (
                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    onClick={onGoToNextLevel}
                  >
                    Next Level
                  </Button>
                )}
              </div>
            </motion.div>
          )
        )}
      </Card>

      {/* 5. Post-module "Still have a doubt?" section */}
      {submitted && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card variant="default" padding="lg" className="space-y-4 border-accent-secondary/25">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-accent-secondary/30 bg-accent-secondary-soft text-accent-secondary">
                  <HelpCircle className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-text-primary">
                    Still have a doubt?
                  </h2>
                  <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
                    Get an immediate demo mock explanation right here and simultaneously share it
                    with the Community for peer approaches.
                  </p>
                </div>
              </div>

              {!showDoubtForm && !activeDoubt && (
                <Button
                  variant="cyan"
                  size="sm"
                  leftIcon={<MessageSquarePlus className="h-4 w-4" />}
                  onClick={() => setShowDoubtForm(true)}
                >
                  Ask a Doubt
                </Button>
              )}
            </div>

            {showDoubtForm && !activeDoubt && (
              <form onSubmit={handleSubmitDoubt} className="space-y-3 pt-2">
                <input
                  type="text"
                  value={doubtTitle}
                  onChange={(e) => setDoubtTitle(e.target.value)}
                  placeholder={`Short question title (e.g. Why is ${level.title} O(n)?)`}
                  required
                  className="h-10 w-full rounded-[11px] border border-border-default bg-void/70 px-3.5 text-sm text-text-primary placeholder:text-text-tertiary focus:border-accent-secondary/60 focus:outline-none"
                />
                <textarea
                  value={doubtBody}
                  onChange={(e) => setDoubtBody(e.target.value)}
                  rows={3}
                  placeholder="Describe the part that feels unclear or an edge case you want explained..."
                  required
                  className="w-full rounded-[11px] border border-border-default bg-void/70 px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:border-accent-secondary/60 focus:outline-none"
                />
                {doubtError && (
                  <div className="rounded-[10px] border border-accent-coral/35 bg-accent-coral-soft px-3 py-2 text-xs text-accent-coral">
                    {doubtError}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-text-tertiary">
                    Demo mode: generates a local mock explanation immediately (no AI backend connected).
                  </span>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setShowDoubtForm(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={isSubmittingDoubt}
                      leftIcon={<Send className="h-3.5 w-3.5" />}
                    >
                      Submit Doubt (+15 XP)
                    </Button>
                  </div>
                </div>
              </form>
            )}

            {activeDoubt && (
              <div className="space-y-4 pt-2 border-t border-border-subtle">
                {/* Student submitted doubt */}
                <div className="rounded-[12px] border border-border-subtle bg-void/50 p-4 space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge tone="primary" size="sm">Posted to Community</Badge>
                    <span className="text-[11px] text-text-tertiary font-mono">
                      {activeDoubt.subjectName} · {activeDoubt.topicName}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-text-primary pt-1">
                    {activeDoubt.title}
                  </p>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {activeDoubt.description}
                  </p>
                </div>

                {/* Instant explanation (clearly separate from community answers) */}
                <div className="rounded-[12px] border border-accent-secondary/30 bg-accent-secondary-soft/45 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-secondary">
                      <Sparkles className="h-3.5 w-3.5" />
                      {activeDoubt.instantExplanation.sourceLabel}
                    </span>
                    <Badge tone="neutral" size="sm" variant="outline">
                      Frontend demo
                    </Badge>
                  </div>
                  <p className="text-sm text-text-primary leading-relaxed">
                    {activeDoubt.instantExplanation.summary}
                  </p>
                  <ul className="space-y-1.5 text-xs text-text-secondary">
                    {activeDoubt.instantExplanation.keyTakeaways.map((tip) => (
                      <li key={tip} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent-secondary shrink-0" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-accent-mint pt-1">
                    Try this: {activeDoubt.instantExplanation.exampleTip}
                  </p>
                </div>

                {/* Follow-up conversation */}
                {activeDoubt.followUps.length > 0 && (
                  <div className="space-y-2">
                    {activeDoubt.followUps.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          'rounded-[11px] px-3.5 py-2.5 text-xs leading-relaxed border',
                          msg.role === 'student'
                            ? 'border-accent-primary/30 bg-accent-primary-soft/60 text-text-primary ml-6'
                            : 'border-border-subtle bg-surface-elevated text-text-secondary mr-6',
                        )}
                      >
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-text-tertiary mb-1">
                          {msg.role === 'student' ? 'You (follow-up)' : 'Instant Explanation (Demo Mock)'}
                        </span>
                        {msg.text}
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSendFollowUp} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={followUpText}
                    onChange={(e) => setFollowUpText(e.target.value)}
                    placeholder="Ask a follow-up question..."
                    className="h-10 flex-1 rounded-[11px] border border-border-default bg-void/70 px-3.5 text-sm text-text-primary placeholder:text-text-tertiary focus:border-accent-secondary/60 focus:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="md"
                    isLoading={isSubmittingFollowUp}
                    leftIcon={<Send className="h-3.5 w-3.5" />}
                  >
                    Follow Up
                  </Button>
                </form>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-text-tertiary">
                    Your doubt is also live in Community for peer answers.
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    onClick={() => navigate('/community?tab=solutions')}
                  >
                    Open in Community
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </motion.div>
      )}
    </motion.div>
  )
}
