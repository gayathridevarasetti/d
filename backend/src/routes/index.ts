import { Router } from 'express'
import { checkDatabaseHealth } from '../config/db.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { getBootstrap } from '../controllers/bootstrapController.js'
import { requireAuth } from '../middleware/auth.js'
import authRoutes from './authRoutes.js'
import profileRoutes from './profileRoutes.js'
import arenaRoutes from './arenaRoutes.js'
import xpRoutes from './xpRoutes.js'
import questRoutes from './questRoutes.js'
import doubtRoutes from './doubtRoutes.js'
import squadRoutes from './squadRoutes.js'
import rewardRoutes from './rewardRoutes.js'
import avatarRoutes from './avatarRoutes.js'
import progressRoutes from './progressRoutes.js'

const apiRouter = Router()

apiRouter.get('/health', async (_req, res) => {
  const db = await checkDatabaseHealth()
  sendSuccess(res, {
    service: 'st-quest-backend',
    status: db.ok ? 'ok' : 'degraded',
    database: db,
    timestamp: new Date().toISOString(),
  }, db.ok ? 200 : 503)
})

apiRouter.get('/bootstrap', requireAuth, getBootstrap)
apiRouter.use('/auth', authRoutes)
apiRouter.use('/profile', profileRoutes)
apiRouter.use('/arena', arenaRoutes)
apiRouter.use('/xp', xpRoutes)
apiRouter.use('/quests', questRoutes)
apiRouter.use('/doubts', doubtRoutes)
apiRouter.use('/squads', squadRoutes)
apiRouter.use('/rewards', rewardRoutes)
apiRouter.use('/avatars', avatarRoutes)
apiRouter.use('/progress', progressRoutes)

export default apiRouter
