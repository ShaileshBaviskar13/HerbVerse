import { Router } from 'express'
import { getGardenPlantsHandler, getPlantHandler, getPlantsHandler } from './plant.controller.js'

export const plantRouter = Router()
plantRouter.get('/plants', getPlantsHandler)
plantRouter.get('/plants/:id', getPlantHandler)

export const gardenRouter = Router()
gardenRouter.get('/garden/plants', getGardenPlantsHandler)
