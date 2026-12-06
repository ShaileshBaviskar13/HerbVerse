import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { getAttemptHandler, startAttemptHandler, submitAttemptHandler } from './quiz.controller.js'

export const quizRouter = Router()
quizRouter.use(requireAuth)
quizRouter.post('/levels/:plantId/attempts', ...startAttemptHandler)
quizRouter.get('/attempts/:attemptId', getAttemptHandler)
quizRouter.post('/attempts/:attemptId/submit', submitAttemptHandler)
