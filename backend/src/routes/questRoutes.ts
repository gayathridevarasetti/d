import { Router } from 'express'
import { claimQuest, listQuests, recordConceptRevision, revealMystery } from '../controllers/questController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/', requireAuth, listQuests)
router.post('/revision/record', requireAuth, recordConceptRevision)
router.post('/:questId/reveal', requireAuth, revealMystery)
router.post('/:questId/claim', requireAuth, claimQuest)

export default router
