import mongoose, { InferSchemaType, model, Schema, type Model } from 'mongoose'
import { GARDEN_PLANT_MAX_ID, LEVEL_COUNT } from '../../config/gameRules.js'
import { configureSafeJson } from '../../db/schema-options.js'

const anatomySchema = new Schema(
  {
    part: { type: String, required: true, maxlength: 40 },
    emoji: { type: String, required: true, maxlength: 8 },
    description: { type: String, required: true },
    color: { type: String, required: true, match: /^#[\da-f]{6}$/i },
  },
  { _id: false, strict: true },
)

const plantSchema = new Schema(
  {
    _id: { type: Number, min: 1, max: LEVEL_COUNT, required: true },
    slug: { type: String, required: true, maxlength: 60 },
    name: { type: String, required: true, maxlength: 80 },
    scientificName: { type: String, required: true, maxlength: 120 },
    family: { type: String, required: true, maxlength: 120 },
    category: { type: String, required: true, maxlength: 120 },
    habitat: { type: String, required: true },
    description: { type: String, required: true },
    uses: {
      type: [{ type: String, required: true }],
      required: true,
      validate: { validator: (value: string[]) => value.length === 5, message: 'Exactly 5 uses are required.' },
    },
    anatomy: {
      type: [anatomySchema],
      required: true,
      validate: { validator: (parts: unknown[]) => parts.length >= 4 && parts.length <= 5 },
    },
    icon: { type: String, required: true, maxlength: 8 },
    accentColor: { type: String, required: true, match: /^#[\da-f]{6}$/i },
    cardGradient: { type: String, required: true },
    gardenX: { type: Number, min: 0, max: 100, default: undefined },
    gardenY: { type: Number, min: 0, max: 100, default: undefined },
    isPublished: { type: Boolean, default: true, required: true },
  },
  { timestamps: true, strict: true, collection: 'plants' },
)

plantSchema.index({ slug: 1 }, { unique: true, name: 'slug_unique' })
plantSchema.pre('validate', function validateGardenCoordinates(next) {
  const hasX = this.gardenX !== undefined && this.gardenX !== null
  const hasY = this.gardenY !== undefined && this.gardenY !== null
  if (
    hasX !== hasY ||
    (this._id <= GARDEN_PLANT_MAX_ID && !hasX) ||
    (this._id > GARDEN_PLANT_MAX_ID && hasX)
  ) {
    this.invalidate(
      'gardenX',
      `Garden coordinates must be paired and exist only for plants 1 to ${GARDEN_PLANT_MAX_ID}.`,
    )
  }
  next()
})

configureSafeJson(plantSchema)

export type PlantDocument = InferSchemaType<typeof plantSchema>
export const PlantModel =
  (mongoose.models.Plant as Model<PlantDocument> | undefined) ?? model<PlantDocument>('Plant', plantSchema)
