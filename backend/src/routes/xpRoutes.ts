import { Router } from 'express'
import { getLeaderboard, getXpBalance, getXpTransactions } from '../controllers/xpController.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/balance', requireAuth, getXpBalance)
router.get('/transactions', requireAuth, getXpTransactions)
router.get('/leaderboard', optionalAuth, getLeaderboard)

export default router
