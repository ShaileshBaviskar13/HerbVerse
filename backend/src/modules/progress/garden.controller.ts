import { z } from 'zod'
import { authenticatedUserId } from '../../middleware/auth.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { parseInput, sendData } from '../../utils/validation.js'
import { listGardenDiscoveries, recordGardenDiscovery } from './garden.service.js'

const discoverySchema = z.object({ plantId: z.number().int().min(1).max(50) }).strict()

export const getDiscoveriesHandler = asyncHandler(async (request, response) => {
  const discoveries = await listGardenDiscoveries(authenticatedUserId(request))
  sendData(response, 200, discoveries)
})

export const postDiscoveryHandler = asyncHandler(async (request, response) => {
  const { plantId } = parseInput(discoverySchema, request.body)
  const result = await recordGardenDiscovery(authenticatedUserId(request), plantId)
  sendData(response, 200, result)
})
