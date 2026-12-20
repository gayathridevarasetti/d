import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, CheckCircle2, Layers } from 'lucide-react'
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui'
import type { NavItem } from '@/types/navigation'

export interface SectionPlaceholderPageProps {
  section: NavItem
}

export function SectionPlaceholderPage({ section }: SectionPlaceholderPageProps) {
  const Icon = section.icon
  const navigate = useNavigate()

  return (
    <motion.div
      key={section.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow={
          <>
            <Badge tone={section.accent} dot size="sm">
              Route shell ready
            </Badge>
            <Badge tone="neutral" variant="outline" size="sm">
              {section.path}
            </Badge>
          </>
        }
        title={section.label}
        description={section.description}
        actions={
          <Button
            variant="secondary"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/discover')}
          >
            Back to Discover
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EmptyState
            icon={<Icon className="h-6 w-6 text-accent-primary" aria-hidden="true" />}
            title={`${section.label} is queued for a future step`}
            description="Navigation, responsive layout, and routing are ready. Interactive Arena, Community, Leaderboard, Entertainment, and Profile flows are live right now."
            action={
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Layers className="h-3.5 w-3.5" />}
                onClick={() => navigate('/arena')}
              >
                Open Learning Arena
              </Button>
            }
          />
        </div>

        <Card variant="default" padding="md" className="space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-text-tertiary">
              Planned scope
            </p>
            <h2 className="mt-1 text-base font-semibold text-text-primary">
              What will live here
            </h2>
          </div>

          <ul className="space-y-3">
            {section.plannedCapabilities.map((capability) => (
              <li key={capability} className="flex items-start gap-2.5 text-sm text-text-secondary">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent-mint/80"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{capability}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </motion.div>
  )
}
