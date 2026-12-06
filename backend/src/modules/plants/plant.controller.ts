import type { Request } from 'express'
import { z } from 'zod'
import { asyncHandler } from '../../utils/async-handler.js'
import { AppError } from '../../utils/app-error.js'
import { sendData } from '../../utils/validation.js'
import { getPublishedPlant, listGardenPlants, listPublishedPlants } from './plant.service.js'

const plantIdSchema = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(50))

function plantId(request: Request): number {
  const parsed = plantIdSchema.safeParse(request.params.id)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Plant id must be an integer from 1 to 50.')
  return parsed.data
}

export const getPlantsHandler = asyncHandler(async (_request, response) => {
  const plants = await listPublishedPlants()
  sendData(response, 200, plants.map((plant) => ({
    id: plant._id,
    name: plant.name,
    scientificName: plant.scientificName,
    category: plant.category,
    icon: plant.icon,
    accentColor: plant.accentColor,
    cardGradient: plant.cardGradient,
  })), 'public, max-age=300')
})

export const getPlantHandler = asyncHandler(async (request, response) => {
  const plant = await getPublishedPlant(plantId(request))
  sendData(response, 200, {
    id: plant._id,
    name: plant.name,
    scientificName: plant.scientificName,
    family: plant.family,
    category: plant.category,
    habitat: plant.habitat,
    description: plant.description,
    uses: plant.uses,
    anatomy: plant.anatomy.map(({ part, emoji, description, color }) => ({ part, emoji, description, color })),
    icon: plant.icon,
    accentColor: plant.accentColor,
    cardGradient: plant.cardGradient,
  }, 'public, max-age=300')
})

export const getGardenPlantsHandler = asyncHandler(async (_request, response) => {
  const plants = await listGardenPlants()
  sendData(response, 200, plants.map((plant) => ({
    id: plant._id,
    name: plant.name,
    scientificName: plant.scientificName,
    description: plant.description,
    x: plant.gardenX,
    y: plant.gardenY,
    icon: plant.icon,
    accentColor: plant.accentColor,
  })), 'public, max-age=300')
})
