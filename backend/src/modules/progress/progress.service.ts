import mongoose from 'mongoose'
import { LEVEL_COUNT, evaluateAchievements, rankFor, starsForScore } from '../../config/gameRules.js'
import { AppError } from '../../utils/app-error.js'
import { UserModel } from '../users/user.model.js'
import { UserProgressModel } from './user-progress.model.js'

export interface LevelView {
  id: number
  unlocked: boolean
  completed: boolean
  stars: number
  bestScore: number
}

export interface GameState {
  levels: LevelView[]
  totalStars: number
  plantsDiscovered: number
  gardenDiscoveries: number
  rank: string
  completionPct: number
}

type LevelEntry = { stars: number; bestScore: number; attemptsCount: number }

function mapEntries(levels: unknown): [string, LevelEntry][] {
  if (levels instanceof Map) return [...levels.entries()] as [string, LevelEntry][]
  if (typeof levels === 'object' && levels !== null) return Object.entries(levels) as [string, LevelEntry][]
  return []
}

export async function buildGameState(userId: string): Promise<GameState> {
  const progress = await UserProgressModel.findOne({ userId }).lean()
  if (!progress) throw new AppError(404, 'NOT_FOUND', 'Progress not found.')
  const levelMap = new Map(mapEntries(progress.levels))
  const levels: LevelView[] = Array.from({ length: LEVEL_COUNT }, (_, index) => {
    const id = index + 1
    const record = levelMap.get(String(id))
    const stars = record?.stars ?? 0
    return {
      id,
      unlocked: Boolean(record),
      completed: stars > 0,
      stars,
      bestScore: record?.bestScore ?? 0,
    }
  })
  const totalStars = levels.reduce((total, level) => total + level.stars, 0)
  const plantsDiscovered = levels.filter((level) => level.completed).length
  return {
    levels,
    totalStars,
    plantsDiscovered,
    gardenDiscoveries: progress.gardenDiscoveries.length,
    rank: rankFor(totalStars),
    completionPct: Math.round((plantsDiscovered / LEVEL_COUNT) * 100),
  }
}

export async function listAchievements(userId: string) {
  const state = await buildGameState(userId)
  return evaluateAchievements({
    plantsDiscovered: state.plantsDiscovered,
    totalStars: state.totalStars,
    gardenDiscoveries: state.gardenDiscoveries,
    levels: state.levels,
  })
}

export function newAchievementIds(before: GameState, after: GameState): string[] {
  const previous = new Set(evaluateAchievements(before).filter((item) => item.unlocked).map((item) => item.id))
  return evaluateAchievements(after).filter((item) => item.unlocked && !previous.has(item.id)).map((item) => item.id)
}

export function gameStateFromProgress(progress: { levels: unknown; gardenDiscoveries: number[] }): GameState {
  const levelMap = new Map(mapEntries(progress.levels))
  const levels: LevelView[] = Array.from({ length: LEVEL_COUNT }, (_, index) => {
    const id = index + 1
    const record = levelMap.get(String(id))
    const stars = record?.stars ?? 0
    return { id, unlocked: Boolean(record), completed: stars > 0, stars, bestScore: record?.bestScore ?? 0 }
  })
  const totalStars = levels.reduce((total, level) => total + level.stars, 0)
  const plantsDiscovered = levels.filter((level) => level.completed).length
  return {
    levels,
    totalStars,
    plantsDiscovered,
    gardenDiscoveries: progress.gardenDiscoveries.length,
    rank: rankFor(totalStars),
    completionPct: Math.round((plantsDiscovered / LEVEL_COUNT) * 100),
  }
}

export interface ImportedLevel {
  id: number
  completed: boolean
  stars: number
  bestScore: number
}

export async function importProgress(userId: string, importedLevels: ImportedLevel[]): Promise<GameState> {
  const byId = new Map(importedLevels.map((level) => [level.id, level]))
  const inconsistent = importedLevels.some((level) => {
    const previous = byId.get(level.id - 1)
    return (
      level.stars !== starsForScore(level.bestScore) ||
      level.completed !== (level.stars > 0) ||
      (level.stars > 0 && level.id > 1 && (previous?.stars ?? 0) === 0)
    )
  })
  if (inconsistent) throw new AppError(400, 'INCONSISTENT_PROGRESS', 'Imported progress does not match the game rules.')

  const session = await mongoose.startSession()
  const furthestCompleted = Math.max(0, ...importedLevels.filter((level) => level.stars > 0).map((level) => level.id))
  const maxImportableLevel = Math.min(LEVEL_COUNT, Math.max(1, furthestCompleted + 1))
  const highestImportedLevel = Math.max(1, ...importedLevels.map((level) => level.id))
  if (highestImportedLevel > maxImportableLevel) {
    throw new AppError(400, 'INCONSISTENT_PROGRESS', 'Imported progress includes locked levels.')
  }
  try {
    await session.withTransaction(async () => {
      const user = await UserModel.findById(userId).session(session)
      if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found.')
      if (user.progressImportedAt) throw new AppError(409, 'ALREADY_IMPORTED', 'Progress has already been imported.')
      const current = await UserProgressModel.findOne({ userId }).session(session)
      if (!current) throw new AppError(404, 'NOT_FOUND', 'Progress not found.')
      const hasStars = [...current.levels.values()].some((level) => level.stars > 0)
      if (hasStars) throw new AppError(409, 'ALREADY_IMPORTED', 'Progress import is no longer available.')

      for (const level of importedLevels) {
        const key = String(level.id)
        const path = `levels.${key}`
        const now = new Date()
        if (!current.levels.has(key)) {
          await UserProgressModel.updateOne(
            { userId, [path]: mongoose.trusted({ $exists: false }) },
            {
              $set: {
                [path]: {
                  stars: level.stars,
                  bestScore: level.bestScore,
                  attemptsCount: 0,
                  unlockedAt: now,
                  firstCompletedAt: level.stars > 0 ? now : null,
                },
              },
            },
            { runValidators: true, session },
          )
          continue
        }

        await UserProgressModel.updateOne(
          { userId },
          { $max: { [`${path}.stars`]: level.stars, [`${path}.bestScore`]: level.bestScore } },
          { runValidators: true, session },
        )
        if (level.stars > 0) {
          await UserProgressModel.updateOne(
            { userId, [`${path}.firstCompletedAt`]: null },
            { $set: { [`${path}.firstCompletedAt`]: now } },
            { session },
          )
        }
      }

      const imported = await UserModel.updateOne(
        { _id: user._id, progressImportedAt: null },
        { $set: { progressImportedAt: new Date() } },
        { session },
      )
      if (imported.modifiedCount !== 1) {
        throw new AppError(409, 'ALREADY_IMPORTED', 'Progress has already been imported.')
      }
    }, { writeConcern: { w: 'majority' } })
  } finally {
    await session.endSession()
  }
  return buildGameState(userId)
}
