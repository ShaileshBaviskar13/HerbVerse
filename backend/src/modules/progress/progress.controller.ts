import { z } from 'zod'
import { LEVEL_COUNT, MAX_SCORE } from '../../config/gameRules.js'
import { authenticatedUserId } from '../../middleware/auth.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { parseInput, sendData } from '../../utils/validation.js'
import { importProgress, listAchievements, buildGameState } from './progress.service.js'

const importSchema = z.object({
  levels: z.array(z.object({
    id: z.number().int().min(1).max(LEVEL_COUNT),
    completed: z.boolean(),
    stars: z.number().int().min(0).max(3),
    bestScore: z.number().int().min(0).max(MAX_SCORE),
  }).strict()).max(50),
}).strict().superRefine(({ levels }, context) => {
  if (new Set(levels.map((level) => level.id)).size !== levels.length) {
    context.addIssue({ code: 'custom', path: ['levels'], message: 'Level ids must be unique.' })
  }
})

export const getGameStateHandler = asyncHandler(async (request, response) => {
  const state = await buildGameState(authenticatedUserId(request))
  sendData(response, 200, state)
})

export const getAchievementsHandler = asyncHandler(async (request, response) => {
  const achievements = await listAchievements(authenticatedUserId(request))
  sendData(response, 200, achievements)
})

export const importProgressHandler = asyncHandler(async (request, response) => {
  const body = parseInput(importSchema, request.body)
  const state = await importProgress(authenticatedUserId(request), body.levels)
  sendData(response, 200, state)
})
