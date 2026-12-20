import { Router } from 'express'
import {
  createSquad,
  joinSquad,
  leaveSquad,
  listSquads,
  postMessage,
  respondInvitation,
  updateGoal,
} from '../controllers/squadController.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/', optionalAuth, listSquads)
router.post('/', requireAuth, createSquad)
router.post('/invitations/:invitationId/respond', requireAuth, respondInvitation)
router.post('/:squadId/join', requireAuth, joinSquad)
router.post('/:squadId/leave', requireAuth, leaveSquad)
router.patch('/:squadId/goal', requireAuth, updateGoal)
router.post('/:squadId/messages', requireAuth, postMessage)

export default router
