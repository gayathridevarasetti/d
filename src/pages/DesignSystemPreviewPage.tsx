import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  Check,
  Clock,
  Compass,
  Copy,
  Flame,
  Layers,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react'
import { BRAND_META, NAV_ITEMS } from '@/config/navigation'
import {
  Avatar,
  AvatarGroup,
  Badge,
  BrandLogo,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  EmptyState,
  IconButton,
  Modal,
  PageHeader,
  ProgressBar,
  ProgressRing,
  SearchInput,
  StreakIndicator,
  Tabs,
  XpIndicator,
  useToast,
} from '@/components/ui'
import type { AccentTone } from '@/types/navigation'

interface ColorSwatch {
  name: string
  token: string
  hex: string
  role: string
  group: 'surface' | 'accent'
}

const COLOR_SWATCHES: ColorSwatch[] = [
  { name: 'Void Base', token: '--color-void', hex: '#060911', role: 'Deepest recessed canvas', group: 'surface' },
  { name: 'Midnight Canvas', token: '--color-canvas', hex: '#090D18', role: 'Main application backdrop', group: 'surface' },
  { name: 'Sidebar Shell', token: '--color-sidebar', hex: '#0C111E', role: 'Persistent navigation rail', group: 'surface' },
  { name: 'Primary Surface', token: '--color-surface', hex: '#111728', role: 'Default card container', group: 'surface' },
  { name: 'Elevated Surface', token: '--color-surface-elevated', hex: '#161F35', role: 'Hover and nested panels', group: 'surface' },
  { name: 'Overlay Surface', token: '--color-surface-overlay', hex: '#1C2640', role: 'Menus, pills, active tracks', group: 'surface' },
  { name: 'Electric Violet', token: '--color-accent-primary', hex: '#7C6CF6', role: 'Primary brand & CTAs', group: 'accent' },
  { name: 'Signal Cyan', token: '--color-accent-secondary', hex: '#22D3EE', role: 'Secondary cues & discovery', group: 'accent' },
  { name: 'Mastery Mint', token: '--color-accent-mint', hex: '#34D399', role: 'Completion & verified growth', group: 'accent' },
  { name: 'Streak Amber', token: '--color-accent-amber', hex: '#F5B74C', role: 'Streaks & milestone highlights', group: 'accent' },
  { name: 'Match Coral', token: '--color-accent-coral', hex: '#F87171', role: 'Urgent cues & battle alerts', group: 'accent' },
]

interface AchievementSample {
  id: string
  title: string
  criteria: string
  tone: AccentTone
  state: 'unlocked' | 'progress' | 'locked'
  progress: number
  icon: typeof Award
}

const ACHIEVEMENT_SAMPLES: AchievementSample[] = [
  {
    id: 'spark',
    title: 'First Five Minutes',
    criteria: 'Complete one focused micro-quest',
    tone: 'mint',
    state: 'unlocked',
    progress: 100,
    icon: Sparkles,
  },
  {
    id: 'cadence',
    title: 'Steady Signal',
    criteria: 'Maintain a 7-day learning cadence',
    tone: 'amber',
    state: 'progress',
    progress: 72,
    icon: Flame,
  },
  {
    id: 'perspective',
    title: 'Second Angle',
    criteria: 'Compare 3 peer problem-solving paths',
    tone: 'secondary',
    state: 'progress',
    progress: 45,
    icon: Compass,
  },
  {
    id: 'architect',
    title: 'Systems Thinker',
    criteria: 'Master an entire core concept world',
    tone: 'primary',
    state: 'locked',
    progress: 15,
    icon: ShieldCheck,
  },
]

const PREVIEW_TABS = [
  { value: 'overview', label: 'Overview', icon: <Layers className="h-3.5 w-3.5" /> },
  { value: 'tokens', label: 'Palette & Type', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { value: 'components', label: 'Controls & States', icon: <Zap className="h-3.5 w-3.5" /> },
  { value: 'routes', label: 'Navigation Map', icon: <Compass className="h-3.5 w-3.5" />, badge: NAV_ITEMS.length },
] as const

type PreviewTab = (typeof PREVIEW_TABS)[number]['value']

const fadeInUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const },
}

export function DesignSystemPreviewPage() {
  const { showToast } = useToast()
  const [activeTab, setActiveTab] = useState<PreviewTab>('overview')
  const [cardModeTab, setCardModeTab] = useState<'solo' | 'squad'>('solo')
  const [searchValue, setSearchValue] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [showSkeleton, setShowSkeleton] = useState(false)
  const [copiedHex, setCopiedHex] = useState<string | null>(null)
  const [bookmarked, setBookmarked] = useState(false)
  const [isButtonLoading, setIsButtonLoading] = useState(false)

  const handleCopyHex = (swatch: ColorSwatch) => {
    navigator.clipboard?.writeText(swatch.hex).catch(() => undefined)
    setCopiedHex(swatch.hex)
    showToast({
      tone: 'success',
      title: `Copied ${swatch.hex}`,
      description: `${swatch.name} (${swatch.token})`,
      durationMs: 2200,
    })
    window.setTimeout(() => {
      setCopiedHex((prev) => (prev === swatch.hex ? null : prev))
    }, 1800)
  }

  const handleSimulateLoading = () => {
    setIsButtonLoading(true)
    window.setTimeout(() => {
      setIsButtonLoading(false)
      showToast({
        tone: 'xp',
        title: 'Interaction state verified',
        description: 'Illustrative +40 XP toast pattern rendered cleanly.',
      })
    }, 900)
  }

  return (
    <div className="space-y-8 pb-8">
      {/* Top Page Header */}
      <PageHeader
        eyebrow={
          <>
            <Badge tone="primary" dot size="sm">
              {BRAND_META.challengeCode}
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              Step 1 · Visual System Preview
            </Badge>
          </>
        }
        title="st. QUEST Design System"
        description="Dark, focused, and futuristic visual foundation built to turn five everyday minutes into meaningful engineering curiosity. Sample numbers below are illustrative UI tokens only."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<Bell className="h-4 w-4" />}
              onClick={() =>
                showToast({
                  tone: 'xp',
                  title: 'Preview notification',
                  description: 'Subtle toast feedback ready for XP updates, streaks, and squad notes.',
                })
              }
            >
              Test Toast
            </Button>
            <Button
              variant="primary"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={() => setModalOpen(true)}
            >
              Open Modal Preview
            </Button>
          </>
        }
      />

      {/* Brand Hero Showcase — product-authentic feel */}
      <motion.section {...fadeInUp}>
        <Card
          variant="default"
          padding="none"
          className="relative overflow-hidden border-border-default surface-grid-bg"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-accent-primary/14 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-accent-secondary/10 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <BrandLogo size="lg" showTagline />
              <div className="space-y-2.5">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary leading-tight">
                  Five minutes of discovery, crafted like a product you want to return to.
                </h2>
                <p className="max-w-xl text-sm sm:text-[15px] text-text-secondary leading-relaxed">
                  Balanced for gamers and non-gamers alike — crisp dark surfaces, calm typography,
                  disciplined accents, and responsive micro-interactions without visual noise.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <XpIndicator xp={1240} level={4} delta={40} />
                <StreakIndicator days={7} />
                <Badge tone="mint" icon={<Check className="h-3 w-3" />}>
                  WCAG-aware contrast
                </Badge>
                <Badge tone="neutral" variant="outline">
                  Illustrative metrics
                </Badge>
              </div>
            </div>

            {/* Product card preview */}
            <div className="lg:col-span-5">
              <Card
                variant="accent"
                padding="md"
                className="space-y-4 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge tone="secondary" size="sm" dot>
                        Card Pattern
                      </Badge>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-text-tertiary">
                        <Clock className="h-3 w-3" /> 5 min
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-text-primary pt-1">
                      Example Micro-Quest Surface
                    </h3>
                  </div>
                  <IconButton
                    label={bookmarked ? 'Remove preview bookmark' : 'Bookmark preview card'}
                    variant="surface"
                    size="sm"
                    active={bookmarked}
                    onClick={() => setBookmarked((prev) => !prev)}
                  >
                    <Bookmark
                      className={
                        bookmarked
                          ? 'h-4 w-4 text-accent-primary fill-accent-primary'
                          : 'h-4 w-4'
                      }
                    />
                  </IconButton>
                </div>

                <p className="text-sm text-text-secondary leading-relaxed">
                  Layered midnight containers separate core problem statements from actions,
                  progress meters, and collaborative hints.
                </p>

                <ProgressBar
                  label="Sample module pacing"
                  value={68}
                  tone="primary"
                  showPercent
                  size="sm"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <AvatarGroup overflowCount={2}>
                    <Avatar name="Ananya Rao" size="sm" tone="primary" />
                    <Avatar name="Devon Kim" size="sm" tone="secondary" />
                    <Avatar name="Mira Patel" size="sm" tone="mint" />
                  </AvatarGroup>
                  <Button
                    size="sm"
                    variant="cyan"
                    isLoading={isButtonLoading}
                    onClick={handleSimulateLoading}
                  >
                    Try Interaction
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </Card>
      </motion.section>

      {/* Section Filter Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          options={[...PREVIEW_TABS]}
          value={activeTab}
          onChange={setActiveTab}
          variant="pill"
          ariaLabel="Design system preview sections"
        />
        <span className="text-xs text-text-tertiary">
          Click any color swatch to copy its hex value.
        </span>
      </div>

      {/* ---- Colour Palette ---- */}
      {(activeTab === 'overview' || activeTab === 'tokens') && (
        <motion.section
          key="section-palette"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="space-y-4"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-text-primary">Colour System</h2>
              <p className="text-sm text-text-secondary mt-0.5">
                Midnight navy layering paired with disciplined electric violet, cyan, mint, amber, and coral accents.
              </p>
            </div>
            <Badge tone="neutral" variant="outline" size="sm" className="hidden sm:inline-flex">
              11 core tokens
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_SWATCHES.map((swatch) => {
              const isCopied = copiedHex === swatch.hex
              return (
                <button
                  key={swatch.token}
                  type="button"
                  onClick={() => handleCopyHex(swatch)}
                  className="group flex items-center gap-3.5 rounded-[14px] border border-border-subtle bg-surface p-3 text-left transition-all duration-150 hover:bg-surface-elevated hover:border-border-default cursor-pointer"
                >
                  <span
                    className="h-12 w-12 shrink-0 rounded-[10px] border border-white/10 shadow-inner"
                    style={{ backgroundColor: swatch.hex }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-text-primary truncate">
                        {swatch.name}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-text-tertiary group-hover:text-text-secondary shrink-0">
                        {isCopied ? (
                          <Check className="h-3 w-3 text-accent-mint" />
                        ) : (
                          <Copy className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                        )}
                        {swatch.hex}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-text-secondary truncate">{swatch.role}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-text-tertiary truncate">
                      {swatch.token}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </motion.section>
      )}

      {/* ---- Typography Scale ---- */}
      {(activeTab === 'overview' || activeTab === 'tokens') && (
        <motion.section
          key="section-type"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-semibold text-text-primary">Typography Hierarchy</h2>
            <p className="text-sm text-text-secondary mt-0.5">
              Plus Jakarta Sans for structure, Inter for sustained reading, and JetBrains Mono for XP, streaks, and metadata.
            </p>
          </div>

          <Card variant="default" padding="lg" className="divide-y divide-border-subtle">
            <div className="grid grid-cols-1 gap-2 pb-5 sm:grid-cols-12 sm:items-baseline">
              <span className="sm:col-span-3 font-mono text-[11px] text-text-tertiary">
                Display · 28–32px
              </span>
              <p className="sm:col-span-9 font-display text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Learn together. Solve differently.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:items-baseline">
              <span className="sm:col-span-3 font-mono text-[11px] text-text-tertiary">
                Heading · 20px
              </span>
              <p className="sm:col-span-9 font-display text-xl font-semibold tracking-tight text-text-primary">
                Interactive concept worlds instead of passive chapter lists
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:items-baseline">
              <span className="sm:col-span-3 font-mono text-[11px] text-text-tertiary">
                Body · 14–15px
              </span>
              <p className="sm:col-span-9 text-sm sm:text-[15px] text-text-secondary leading-relaxed max-w-2xl">
                Designed for clarity on late-night study sessions and quick mobile breaks alike. High-contrast off-white copy rests on calm midnight surfaces to reduce visual fatigue.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 pt-5 sm:grid-cols-12 sm:items-baseline">
              <span className="sm:col-span-3 font-mono text-[11px] text-text-tertiary">
                Numeric / Mono · 12px
              </span>
              <div className="sm:col-span-9 flex flex-wrap items-center gap-4 font-mono font-tabular text-xs text-text-secondary">
                <span className="text-text-primary">1,240 XP</span>
                <span className="text-accent-amber">7-DAY STREAK</span>
                <span className="text-accent-secondary">LVL 04 · 68%</span>
                <span className="text-accent-mint">CTRL + K</span>
              </div>
            </div>
          </Card>
        </motion.section>
      )}

      {/* ---- Progress, XP, Streaks & Achievements ---- */}
      {(activeTab === 'overview' || activeTab === 'components') && (
        <motion.section
          key="section-gamification"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-semibold text-text-primary">
              Progress, Indicators &amp; Badges
            </h2>
            <p className="text-sm text-text-secondary mt-0.5">
              Restrained game-inspired feedback signals built for daily curiosity. Values are illustrative UI samples.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Linear & Ring Progress */}
            <Card variant="default" padding="md" className="lg:col-span-7 space-y-5">
              <CardHeader
                title="Progress Indicators"
                subtitle="Smooth animated tracks and radial rings with tabular numerals."
                action={<Badge tone="neutral" size="sm">Sample curve</Badge>}
              />

              <div className="flex flex-wrap items-center justify-around gap-4 rounded-[14px] border border-border-subtle bg-void/45 p-4">
                <ProgressRing value={68} tone="primary" sublabel="Level" />
                <ProgressRing value={84} tone="secondary" sublabel="Arena" />
                <ProgressRing value={100} tone="mint" sublabel="Goal" />
                <ProgressRing value={42} tone="amber" sublabel="Streak" />
              </div>

              <div className="space-y-3.5">
                <ProgressBar
                  label="Primary XP Track"
                  value={1240}
                  max={1800}
                  valueLabel="1,240 / 1,800 XP"
                  tone="primary"
                />
                <ProgressBar
                  label="Concept Mastery Signal"
                  value={84}
                  tone="secondary"
                  showPercent
                />
                <ProgressBar
                  label="Daily Focus Target"
                  value={100}
                  tone="mint"
                  valueLabel="Complete"
                />
              </div>
            </Card>

            {/* XP, Streak & Badge Matrix */}
            <Card variant="default" padding="md" className="lg:col-span-5 space-y-5">
              <CardHeader
                title="Telemetry &amp; Status Chips"
                subtitle="Compact, scannable pills for headers, cards, and summaries."
              />

              <div className="space-y-3">
                <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                  XP &amp; Streak States
                </p>
                <div className="flex flex-wrap gap-2">
                  <XpIndicator xp={1240} level={4} />
                  <XpIndicator xp={450} delta={25} />
                  <StreakIndicator days={7} />
                  <StreakIndicator days={0} active={false} label="idle" />
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                  Badges
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="primary" dot>Discover</Badge>
                  <Badge tone="secondary" icon={<Compass className="h-3 w-3" />}>Explore</Badge>
                  <Badge tone="mint" icon={<Check className="h-3 w-3" />}>Mastered</Badge>
                  <Badge tone="amber" icon={<Trophy className="h-3 w-3" />}>Milestone</Badge>
                  <Badge tone="coral" icon={<Swords className="h-3 w-3" />}>Duel</Badge>
                  <Badge tone="neutral" variant="outline">Draft</Badge>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                  Avatars &amp; Presence
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name="Rohan Mehta" size="sm" tone="primary" status="online" />
                  <Avatar name="Elena Chen" size="md" tone="secondary" status="focus" />
                  <Avatar name="Kabir Nair" size="md" tone="mint" status="offline" />
                  <AvatarGroup overflowCount={3}>
                    <Avatar name="A S" size="sm" tone="amber" />
                    <Avatar name="B K" size="sm" tone="coral" />
                    <Avatar name="C M" size="sm" tone="primary" />
                  </AvatarGroup>
                </div>
              </div>
            </Card>
          </div>

          {/* Achievement Badges Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ACHIEVEMENT_SAMPLES.map((item) => {
              const Icon = item.icon
              const isLocked = item.state === 'locked'
              return (
                <Card
                  key={item.id}
                  variant="interactive"
                  padding="md"
                  className={isLocked ? 'opacity-80' : undefined}
                >
                  <div className="flex items-start justify-between gap-2 mb-3.5">
                    <span
                      className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border-default bg-surface-overlay"
                      aria-hidden="true"
                    >
                      {isLocked ? (
                        <Lock className="h-4 w-4 text-text-tertiary" />
                      ) : (
                        <Icon className="h-4 w-4 text-accent-primary" />
                      )}
                    </span>
                    <Badge
                      tone={item.state === 'unlocked' ? 'mint' : item.state === 'locked' ? 'neutral' : item.tone}
                      size="sm"
                    >
                      {item.state === 'unlocked'
                        ? 'Earned'
                        : item.state === 'locked'
                          ? 'Locked'
                          : 'In progress'}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-text-primary">{item.title}</h3>
                  <p className="mt-1 text-xs text-text-secondary leading-relaxed">
                    {item.criteria}
                  </p>
                  <div className="mt-4">
                    <ProgressBar value={item.progress} tone={isLocked ? 'neutral' : item.tone} size="sm" />
                  </div>
                </Card>
              )
            })}
          </div>
        </motion.section>
      )}

      {/* ---- Buttons, Inputs, Tabs, Skeletons & Empty States ---- */}
      {(activeTab === 'overview' || activeTab === 'components') && (
        <motion.section
          key="section-controls"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-text-primary">
                Interactive Controls &amp; Feedback States
              </h2>
              <p className="text-sm text-text-secondary mt-0.5">
                Consistent hover, focus, active, loading, disabled, empty, and skeleton patterns.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSkeleton((prev) => !prev)}
            >
              {showSkeleton ? 'Show Live Cards' : 'Preview Skeletons'}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Buttons & Icon Buttons */}
            <Card variant="default" padding="md" className="space-y-5">
              <CardHeader title="Buttons &amp; Actions" subtitle="Tactile press response with clear visual priority." />
              <div className="flex flex-wrap gap-2.5">
                <Button variant="primary">Primary Action</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="cyan">Cyan Accent</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-4">
                <Button variant="primary" size="sm">Small</Button>
                <Button variant="primary" size="md">Medium</Button>
                <Button variant="primary" size="lg">Large</Button>
                <Button variant="secondary" isLoading>Loading</Button>
                <Button variant="secondary" disabled>Disabled</Button>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-4">
                <IconButton label="Notifications" variant="surface" dot>
                  <Bell className="h-4 w-4" />
                </IconButton>
                <IconButton label="Discussions" variant="primary">
                  <MessageSquare className="h-4 w-4" />
                </IconButton>
                <IconButton label="Bookmark" variant="ghost">
                  <Bookmark className="h-4 w-4" />
                </IconButton>
                <IconButton label="Locked action" variant="surface" disabled>
                  <Lock className="h-4 w-4" />
                </IconButton>
              </div>
            </Card>

            {/* Search, Tabs & Mode Preview */}
            <Card variant="default" padding="md" className="space-y-5">
              <CardHeader title="Search &amp; Switchers" subtitle="Focus rings, clear buttons, and smooth tab indicators." />
              <SearchInput
                value={searchValue}
                onValueChange={setSearchValue}
                shortcut="Ctrl K"
                placeholder="Filter example UI components..."
              />
              <Tabs
                variant="underline"
                value={cardModeTab}
                onChange={setCardModeTab}
                options={[
                  { value: 'solo', label: 'Solo Focus', badge: 2 },
                  { value: 'squad', label: 'Squad Mode', badge: 4 },
                ]}
              />
              <Card variant="inset" padding="sm">
                <p className="text-xs text-text-secondary leading-relaxed">
                  {cardModeTab === 'solo'
                    ? 'Solo Focus emphasizes quiet distraction-free typography, clear step progress, and quick five-minute completion cues.'
                    : 'Squad Mode highlights shared goals, compact avatar stacks, and calm peer comparison without noisy banners.'}
                </p>
              </Card>
            </Card>
          </div>

          {/* Loading Skeletons vs Empty State */}
          {showSkeleton ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <EmptyState
                icon={<Compass className="h-5 w-5 text-accent-secondary" />}
                title="Empty state pattern"
                description="Used when a student has no saved quests, squad invites, or search matches yet — calm, clear, and always offering one next step."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      showToast({
                        tone: 'info',
                        title: 'Empty state action triggered',
                        description: 'Replace with live navigation or creation flow later.',
                      })
                    }
                  >
                    Explore Action
                  </Button>
                }
              />
              <Card variant="default" padding="md" className="flex flex-col justify-between gap-4">
                <CardHeader
                  title="Skeleton &amp; Dialog Patterns"
                  subtitle="Toggle skeletons above or open the reusable accessible dialog."
                />
                <div className="space-y-2.5">
                  <p className="text-sm text-text-secondary leading-relaxed">
                    Modals trap focus visuals cleanly with Escape-key dismissal, backdrop blur,
                    and smooth enter/exit transitions using Framer Motion.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                    Launch Modal
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSkeleton(true)}
                  >
                    Show Skeletons
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </motion.section>
      )}

      {/* ---- Application Navigation Architecture ---- */}
      {(activeTab === 'overview' || activeTab === 'routes') && (
        <motion.section
          key="section-routes"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-text-primary">
                Navigation Architecture
              </h2>
              <p className="text-sm text-text-secondary mt-0.5">
                All {NAV_ITEMS.length} primary application sections are implemented and wired in the sidebar and router shell.
              </p>
            </div>
            <Badge tone="secondary" size="sm">{NAV_ITEMS.length} routes wired</Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className="group flex flex-col gap-2.5 rounded-[14px] border border-border-subtle bg-surface p-4 transition-all duration-150 hover:bg-surface-elevated hover:border-border-default hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-surface-overlay text-text-secondary group-hover:text-accent-primary transition-colors">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-text-tertiary opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-primary truncate">
                      {item.label}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-text-tertiary truncate">
                      {item.path}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </motion.section>
      )}

      {/* Modal Preview */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Dialog & Focus Surface"
        description="Reusable modal component built for future quest briefings, squad invites, and quick explanations."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false)
                showToast({
                  tone: 'success',
                  title: 'Dialog confirmed',
                  description: 'Modal closed cleanly and returned focus to the workspace.',
                })
              }}
            >
              Confirm Preview
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary leading-relaxed">
            Surface elevation, hairline borders, and subtle backdrop blur keep modals distinct
            from the underlying workspace without harsh glows or heavy shadows.
          </p>
          <div className="rounded-[12px] border border-border-subtle bg-void/55 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-secondary font-medium">Example progress check</span>
              <span className="font-mono text-accent-secondary">Step 1 of N</span>
            </div>
            <ProgressBar value={100} tone="mint" size="sm" />
          </div>
        </div>
      </Modal>
    </div>
  )
}
