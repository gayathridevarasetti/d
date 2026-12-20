import { Router } from 'express'
import {
  addFollowUp,
  createAnswer,
  createDoubt,
  listDoubts,
  toggleHelpful,
  toggleSaveAnswer,
} from '../controllers/doubtController.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/', optionalAuth, listDoubts)
router.post('/', requireAuth, createDoubt)
router.post('/:doubtId/answers', requireAuth, createAnswer)
router.post('/:doubtId/follow-ups', requireAuth, addFollowUp)
router.post('/answers/:answerId/helpful', requireAuth, toggleHelpful)
router.post('/answers/:answerId/save', requireAuth, toggleSaveAnswer)

export default router
