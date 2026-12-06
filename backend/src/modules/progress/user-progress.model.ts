import mongoose, { InferSchemaType, model, Schema, type Model } from 'mongoose'
import { GARDEN_PLANT_MAX_ID, MAX_SCORE } from '../../config/gameRules.js'
import { configureSafeJson } from '../../db/schema-options.js'

const levelProgressSchema = new Schema(
  {
    stars: { type: Number, required: true, min: 0, max: 3, default: 0 },
    bestScore: { type: Number, required: true, min: 0, max: MAX_SCORE, default: 0 },
    attemptsCount: { type: Number, required: true, min: 0, default: 0 },
    unlockedAt: { type: Date, required: true, default: Date.now },
    firstCompletedAt: { type: Date, default: null },
  },
  { _id: false, strict: true },
)

const userProgressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    levels: {
      type: Map,
      of: levelProgressSchema,
      required: true,
      default: () => new Map(),
    },
    gardenDiscoveries: {
      type: [{ type: Number, min: 1, max: GARDEN_PLANT_MAX_ID }],
      required: true,
      default: [],
      validate: {
        validator: (ids: number[]) => ids.length <= GARDEN_PLANT_MAX_ID && new Set(ids).size === ids.length,
        message: 'Garden discoveries must be unique and contain at most 15 plants.',
      },
    },
  },
  { timestamps: true, strict: true, collection: 'userProgress' },
)

configureSafeJson(userProgressSchema)
userProgressSchema.index({ userId: 1 }, { unique: true, name: 'user_id_unique' })

export type UserProgressDocument = InferSchemaType<typeof userProgressSchema>
export const UserProgressModel =
  (mongoose.models.UserProgress as Model<UserProgressDocument> | undefined) ??
  model<UserProgressDocument>('UserProgress', userProgressSchema)
