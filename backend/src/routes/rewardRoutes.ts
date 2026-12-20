import { Router } from 'express'
import { listRedemptions, listRewards, redeemReward } from '../controllers/rewardController.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/', optionalAuth, listRewards)
router.get('/redemptions', requireAuth, listRedemptions)
router.post('/:rewardId/redeem', requireAuth, redeemReward)

export default router
