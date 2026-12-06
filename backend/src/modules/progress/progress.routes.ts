import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { getAchievementsHandler, getGameStateHandler, importProgressHandler } from './progress.controller.js'
import { getDiscoveriesHandler, postDiscoveryHandler } from './garden.controller.js'

export const gameRouter = Router()
gameRouter.use(requireAuth)
gameRouter.get('/me/game-state', getGameStateHandler)
gameRouter.get('/me/achievements', getAchievementsHandler)
gameRouter.post('/me/progress/import', importProgressHandler)
gameRouter.get('/garden/discoveries', getDiscoveriesHandler)
gameRouter.post('/garden/discoveries', postDiscoveryHandler)
