import { Router } from 'express'
import {
  getLevelDetail,
  listLevels,
  listSubjects,
  listTopics,
  submitLevelAttempt,
} from '../controllers/arenaController.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/subjects', listSubjects)
router.get('/subjects/:subjectId/topics', listTopics)
router.get('/subjects/:subjectId/topics/:topicId/levels', optionalAuth, listLevels)
router.get('/levels/:levelId', optionalAuth, getLevelDetail)
router.post('/levels/:levelId/attempt', requireAuth, submitLevelAttempt)

export default router
