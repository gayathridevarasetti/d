import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { PlaySquare, Sparkles } from 'lucide-react'
import { Badge, Button, Modal } from '@/components/ui'
import { useAppState } from '@/context/AppStateContext'

export function EntertainmentUnlockModal() {
  const navigate = useNavigate()
  const { unlockPopupOpen, dismissUnlockPopup } = useAppState()

  const handleExplore = () => {
    dismissUnlockPopup()
    navigate('/entertainment')
  }

  return (
    <Modal
      open={unlockPopupOpen}
      onClose={dismissUnlockPopup}
      title="Five minutes complete!"
      description="You earned a curated Student Tribe break."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={dismissUnlockPopup}>
            Maybe Later
          </Button>
          <Button
            variant="primary"
            leftIcon={<PlaySquare className="h-4 w-4" />}
            onClick={handleExplore}
          >
            Explore Entertainment
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center py-2 space-y-4">
        <motion.div
          initial={{ scale: 0.85, rotate: -6 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          className="relative inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-accent-coral/35 bg-gradient-to-br from-accent-coral/20 via-accent-primary/15 to-surface shadow-[0_0_32px_-8px_rgba(248,113,113,0.45)]"
        >
          <Sparkles className="h-7 w-7 text-accent-amber" aria-hidden="true" />
        </motion.div>

        <div className="space-y-2">
          <Badge tone="mint" size="sm" dot>
            Entertainment unlocked
          </Badge>
          <p className="text-sm text-text-secondary leading-relaxed max-w-xs">
            Great momentum! You stayed actively engaged for five minutes. Take a quick recharge
            with the Student Tribe feed — or keep learning right where you are.
          </p>
        </div>
      </div>
    </Modal>
  )
}
