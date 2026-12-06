import mongoose from 'mongoose'
import { PlantModel } from './plant.model.js'
import { AppError } from '../../utils/app-error.js'

export async function listPublishedPlants() {
  return PlantModel.find({ isPublished: true })
    .select('_id name scientificName category icon accentColor cardGradient')
    .sort({ _id: 1 })
    .lean()
}

export async function getPublishedPlant(id: number) {
  const plant = await PlantModel.findOne({ _id: id, isPublished: true }).lean()
  if (!plant) throw new AppError(404, 'NOT_FOUND', 'Plant not found.')
  return plant
}

export async function listGardenPlants() {
  return PlantModel.find({ isPublished: true, gardenX: mongoose.trusted({ $exists: true, $ne: null }) })
    .sort({ _id: 1 })
    .lean()
}
