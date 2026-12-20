import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Clock,
  Compass,
  Film,
  Lock,
  Play,
  PlaySquare,
  Sparkles,
  Tv,
} from 'lucide-react'
import { ENTERTAINMENT_UNLOCK_SECONDS, formatCountdown } from '@/config/constants'
import { ENTERTAINMENT_VIDEOS } from '@/data/entertainmentData'
import { useAppState } from '@/context/AppStateContext'
import {
  Badge,
  Button,
  Card,
  Modal,
  PageHeader,
  ProgressBar,
  ProgressRing,
  Tabs,
} from '@/components/ui'
import type { EntertainmentVideo } from '@/types/app'

const CATEGORY_TABS = [
  { value: 'All', label: 'All' },
  { value: 'Tech Stories', label: 'Tech Stories' },
  { value: 'Campus Life', label: 'Campus Life' },
  { value: 'Career & Prep', label: 'Career & Prep' },
  { value: 'Quick Breaks', label: 'Quick Breaks' },
] as const

type CategoryFilter = (typeof CATEGORY_TABS)[number]['value']

export function EntertainmentPage() {
  const navigate = useNavigate()
  const { state, remainingEntertainmentSeconds } = useAppState()
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [activeVideo, setActiveVideo] = useState<EntertainmentVideo | null>(null)

  const progressPct = Math.min(
    100,
    Math.round((state.activeUsageSeconds / ENTERTAINMENT_UNLOCK_SECONDS) * 100),
  )

  // STRICT RULE: Before the 5-minute threshold, render ZERO videos, thumbnails, titles, or URLs.
  if (!state.entertainmentUnlocked) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-6 pb-8"
      >
        <PageHeader
          eyebrow={
            <Badge tone="coral" dot size="sm">
              Locked Break Space
            </Badge>
          }
          title="Entertainment"
          description="Student Tribe breaks unlock naturally after five minutes of active learning and exploration."
        />

        <Card
          variant="default"
          padding="lg"
          className="relative overflow-hidden border-border-default surface-grid-bg"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-64 w-80 rounded-full bg-accent-coral/10 blur-3xl"
          />

          <div className="relative z-10 mx-auto flex max-w-lg flex-col items-center py-6 text-center space-y-6">
            {/* Locked illustration + live countdown ring */}
            <div className="relative flex items-center justify-center">
              <ProgressRing
                value={progressPct}
                size={156}
                strokeWidth={8}
                tone="coral"
                label={formatCountdown(remainingEntertainmentSeconds)}
                sublabel="Remaining"
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-2 -right-2 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-accent-coral/35 bg-surface-elevated text-accent-coral shadow-[0_8px_24px_-8px_rgba(0,0,0,0.9)]"
              >
                <Lock className="h-5 w-5" />
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold text-text-primary">
                Your entertainment break is getting ready!
              </h2>
              <p className="text-sm sm:text-[15px] text-text-secondary leading-relaxed">
                Spend a little time exploring and learning. Your entertainment content will unlock
                after 5 minutes.
              </p>
            </div>

            <div className="w-full space-y-2 rounded-[14px] border border-border-subtle bg-void/55 p-4 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
                  <Clock className="h-3.5 w-3.5 text-accent-amber" />
                  Active foreground engagement
                </span>
                <span className="font-mono text-text-primary">
                  {formatCountdown(state.activeUsageSeconds)} /{' '}
                  {formatCountdown(ENTERTAINMENT_UNLOCK_SECONDS)}
                </span>
              </div>
              <ProgressBar value={progressPct} tone="coral" size="md" />
              <p className="text-[11px] text-text-tertiary">
                Timer pauses automatically when this browser tab is hidden and persists while you
                navigate between pages.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button
                variant="primary"
                leftIcon={<Compass className="h-4 w-4" />}
                onClick={() => navigate('/arena')}
              >
                Explore Learning Arena
              </Button>
              <Button variant="secondary" onClick={() => navigate('/community')}>
                Help a Peer in Community
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>
    )
  }

  // UNLOCKED VIEW (after 5 minutes)
  const filteredVideos =
    category === 'All'
      ? ENTERTAINMENT_VIDEOS
      : ENTERTAINMENT_VIDEOS.filter((v) => v.category === category)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6 pb-8"
    >
      <PageHeader
        eyebrow={
          <>
            <Badge tone="mint" dot size="sm">
              Unlocked · Break Earned
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              Student Tribe Feed
            </Badge>
          </>
        }
        title="Entertainment — Student Tribe"
        description="Curated recharge feed unlocked after five minutes of active engagement. Placeholder video slots are clearly labelled until verified Student Tribe YouTube URLs are added."
      />

      <Card variant="inset" padding="sm" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-text-secondary">
          <Sparkles className="h-4 w-4 text-accent-amber shrink-0" />
          <span>
            No fake YouTube URLs are embedded. Each card is a data-driven slot ready for official{' '}
            <code className="font-mono text-text-primary">youtubeEmbedUrl</code> links in{' '}
            <code className="font-mono text-text-primary">src/data/entertainmentData.ts</code>.
          </span>
        </div>
        <Badge tone="amber" size="sm">
          Placeholder slots
        </Badge>
      </Card>

      <Tabs
        options={[...CATEGORY_TABS]}
        value={category}
        onChange={setCategory}
        variant="pill"
        ariaLabel="Entertainment video categories"
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {filteredVideos.map((video) => (
          <Card
            key={video.id}
            variant="interactive"
            padding="none"
            className="flex flex-col overflow-hidden"
            onClick={() => setActiveVideo(video)}
          >
            {/* Thumbnail slot (clean visual frame without inventing external video URLs) */}
            <div className="relative aspect-video w-full overflow-hidden border-b border-border-subtle bg-gradient-to-br from-surface-elevated via-void to-surface-overlay flex flex-col items-center justify-center p-4 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-sm text-text-primary transition-transform duration-200 hover:scale-105">
                <Play className="h-5 w-5 fill-current ml-0.5" />
              </div>
              <span className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-border-default bg-void/75 px-2.5 py-0.5 font-mono text-[10px] text-text-secondary">
                <Tv className="h-3 w-3 text-accent-secondary" />
                {video.isPlaceholder ? 'Verified URL slot' : 'YouTube Embed'}
              </span>
              <span className="absolute bottom-2.5 right-2.5 rounded-md bg-void/85 px-2 py-0.5 font-mono text-[11px] font-medium text-text-primary">
                {video.durationLabel}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone={video.accent} size="sm">
                  {video.category}
                </Badge>
                {video.isPlaceholder && (
                  <span className="font-mono text-[10px] text-text-tertiary">Placeholder</span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-text-primary leading-snug">
                {video.title}
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed flex-1">
                {video.description}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {/* Responsive Player Modal (embeds YouTube iframe cleanly once real URL is supplied) */}
      <Modal
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        title={activeVideo?.title ?? 'Student Tribe Player'}
        description={activeVideo?.category}
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setActiveVideo(null)}>
            Close Player
          </Button>
        }
      >
        {activeVideo && (
          <div className="space-y-4">
            {activeVideo.youtubeEmbedUrl ? (
              <div className="aspect-video w-full overflow-hidden rounded-[14px] border border-border-default bg-void">
                <iframe
                  src={activeVideo.youtubeEmbedUrl}
                  title={activeVideo.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="aspect-video w-full rounded-[14px] border border-dashed border-border-default bg-void/65 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-secondary/30 bg-accent-secondary-soft text-accent-secondary">
                  <Film className="h-6 w-6" />
                </span>
                <div className="space-y-1 max-w-md">
                  <p className="text-sm font-semibold text-text-primary">
                    Student Tribe Video Slot Ready
                  </p>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {activeVideo.placeholderNote} No fabricated YouTube link is loaded in this
                    prototype.
                  </p>
                </div>
              </div>
            )}

            <p className="text-sm text-text-secondary leading-relaxed">
              {activeVideo.description}
            </p>
            <div className="flex items-center gap-2 text-xs text-text-tertiary">
              <PlaySquare className="h-3.5 w-3.5 text-accent-coral" />
              <span>Responsive 16:9 YouTube embed container configured.</span>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  )
}
