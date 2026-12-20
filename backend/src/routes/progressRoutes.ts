import { Router } from 'express'
import { getSkillPassport } from '../controllers/passportController.js'
import { listActivity } from '../controllers/activityController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/passport', requireAuth, getSkillPassport)
router.get('/activity', requireAuth, listActivity)

export default router
