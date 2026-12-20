import { Router } from 'express'
import { listAvatars, purchaseAvatar, selectAvatar } from '../controllers/avatarController.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/', optionalAuth, listAvatars)
router.post('/:avatarId/purchase', requireAuth, purchaseAvatar)
router.post('/:avatarId/select', requireAuth, selectAvatar)

export default router
