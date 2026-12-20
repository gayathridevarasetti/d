import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { AppStateProvider } from '@/context/AppStateContext'
import { AppShell } from '@/components/layout'
import { BrandLogo, ToastProvider } from '@/components/ui'
import { AuthPage } from '@/pages/AuthPage'
import { DiscoverPage } from '@/pages/DiscoverPage'
import { LearningArenaPage } from '@/pages/LearningArenaPage'
import { DailyQuestsPage } from '@/pages/DailyQuestsPage'
import { AskExplorePage } from '@/pages/AskExplorePage'
import { CommunityPage } from '@/pages/CommunityPage'
import { CompetePage } from '@/pages/CompetePage'
import { StudySquadsPage } from '@/pages/StudySquadsPage'
import { EntertainmentPage } from '@/pages/EntertainmentPage'
import { RewardsPage } from '@/pages/RewardsPage'
import { SkillPassportPage } from '@/pages/SkillPassportPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { DesignSystemPreviewPage } from '@/pages/DesignSystemPreviewPage'

function AppRouterGate() {
  const { authStatus } = useAuth()

  if (authStatus === 'checking') {
    return (
      <div className="min-h-dvh w-full bg-canvas text-text-primary flex flex-col items-center justify-center gap-4">
        <BrandLogo size="lg" />
        <div className="inline-flex items-center gap-2 text-xs text-text-secondary">
          <Loader2 className="h-4 w-4 animate-spin text-accent-primary" />
          Checking session &amp; backend health...
        </div>
      </div>
    )
  }

  if (authStatus === 'unauthenticated') {
    return <AuthPage />
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DiscoverPage />} />
        <Route path="/discover" element={<DiscoverPage />} />

        {/* Learning Arena: 3 levels + interactive level module */}
        <Route path="/arena" element={<LearningArenaPage />} />
        <Route path="/arena/:subjectId" element={<LearningArenaPage />} />
        <Route path="/arena/:subjectId/:topicId" element={<LearningArenaPage />} />
        <Route path="/arena/:subjectId/:topicId/:levelId" element={<LearningArenaPage />} />

        {/* Complete Interactive Sections */}
        <Route path="/quests" element={<DailyQuestsPage />} />
        <Route path="/ask" element={<AskExplorePage />} />
        <Route path="/community" element={<CommunityPage />} />
        <Route path="/compete" element={<CompetePage />} />
        <Route path="/squads" element={<StudySquadsPage />} />
        <Route path="/entertainment" element={<EntertainmentPage />} />
        <Route path="/rewards" element={<RewardsPage />} />
        <Route path="/passport" element={<SkillPassportPage />} />
        <Route path="/profile" element={<ProfilePage />} />

        {/* Preserved Step 1 Design System Reference */}
        <Route path="/design-system" element={<DesignSystemPreviewPage />} />

        <Route path="*" element={<Navigate to="/discover" replace />} />
      </Routes>
    </AppShell>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <AppStateProvider>
            <BrowserRouter>
              <AppRouterGate />
            </BrowserRouter>
          </AppStateProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  )
}

export default App
