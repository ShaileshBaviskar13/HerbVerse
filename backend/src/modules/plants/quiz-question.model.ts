import mongoose, { InferSchemaType, model, Schema, type Model } from 'mongoose'
import { LEVEL_COUNT, QUESTION_COUNT } from '../../config/gameRules.js'
import { configureSafeJson } from '../../db/schema-options.js'

const optionSchema = new Schema(
  {
    text: { type: String, required: true, maxlength: 300 },
    isCorrect: { type: Boolean, required: true, select: false },
  },
  { _id: true, strict: true },
)

const quizQuestionSchema = new Schema(
  {
    plantId: { type: Number, min: 1, max: LEVEL_COUNT, required: true },
    position: { type: Number, min: 1, max: QUESTION_COUNT, required: true },
    prompt: { type: String, required: true },
    explanation: { type: String, default: null },
    options: {
      type: [optionSchema],
      required: true,
      validate: {
        validator: (options: { isCorrect?: boolean }[]) =>
          options.length === 4 && options.filter((option) => option.isCorrect === true).length === 1,
        message: 'Each question requires exactly four options and one correct option.',
      },
    },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true, strict: true, collection: 'quizQuestions' },
)

quizQuestionSchema.index(
  { plantId: 1, position: 1 },
  { unique: true, partialFilterExpression: { isActive: true }, name: 'active_plant_position_unique' },
)

configureSafeJson(quizQuestionSchema)

export type QuizQuestionDocument = InferSchemaType<typeof quizQuestionSchema>
export const QuizQuestionModel =
  (mongoose.models.QuizQuestion as Model<QuizQuestionDocument> | undefined) ??
  model<QuizQuestionDocument>('QuizQuestion', quizQuestionSchema)
