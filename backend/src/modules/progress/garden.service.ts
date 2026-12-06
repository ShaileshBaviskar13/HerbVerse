import mongoose from 'mongoose'
import { AppError } from '../../utils/app-error.js'
import { PlantModel } from '../plants/plant.model.js'
import { UserProgressModel } from './user-progress.model.js'

export async function listGardenDiscoveries(userId: string): Promise<number[]> {
  const progress = await UserProgressModel.findOne({ userId }).select('gardenDiscoveries').lean()
  if (!progress) throw new AppError(404, 'NOT_FOUND', 'Progress not found.')
  return progress.gardenDiscoveries
}

export async function recordGardenDiscovery(userId: string, plantId: number) {
  const plant = await PlantModel.findOne({
    _id: plantId,
    isPublished: true,
    gardenX: mongoose.trusted({ $exists: true, $ne: null }),
  }).select('_id').lean()
  if (!plant) throw new AppError(400, 'VALIDATION_ERROR', 'Plant is not part of the virtual garden.')

  const updated = await UserProgressModel.updateOne(
    { userId, gardenDiscoveries: mongoose.trusted({ $ne: plantId }) },
    { $addToSet: { gardenDiscoveries: plantId } },
    { runValidators: true },
  )
  const progress = await UserProgressModel.findOne({ userId }).select('gardenDiscoveries').lean()
  if (!progress) throw new AppError(404, 'NOT_FOUND', 'Progress not found.')
  return {
    plantId,
    alreadyDiscovered: updated.modifiedCount === 0,
    gardenDiscoveries: progress.gardenDiscoveries.length,
  }
}
