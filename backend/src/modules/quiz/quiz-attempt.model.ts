import mongoose, { InferSchemaType, model, Schema, type Model } from 'mongoose'
import { LEVEL_COUNT, MAX_SCORE, QUESTION_COUNT } from '../../config/gameRules.js'
import { configureSafeJson } from '../../db/schema-options.js'

const attemptQuestionSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, required: true },
    optionOrder: {
      type: [Schema.Types.ObjectId],
      required: true,
      validate: { validator: (value: Schema.Types.ObjectId[]) => value.length === 4 },
    },
  },
  { _id: false, strict: true },
)

const answerSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, required: true },
    selectedOptionId: { type: Schema.Types.ObjectId, default: null },
    isCorrect: { type: Boolean, required: true },
  },
  { _id: false, strict: true },
)

const quizAttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    plantId: { type: Number, min: 1, max: LEVEL_COUNT, required: true },
    status: { type: String, enum: ['in_progress', 'submitted', 'expired'], required: true },
    questions: {
      type: [attemptQuestionSchema],
      required: true,
      validate: { validator: (value: unknown[]) => value.length === QUESTION_COUNT },
    },
    answers: { type: [answerSchema], default: undefined },
    startedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null },
    score: { type: Number, min: 0, max: MAX_SCORE, default: null },
    correctCount: { type: Number, min: 0, max: QUESTION_COUNT, default: null },
    stars: { type: Number, min: 0, max: 3, default: null },
  },
  { timestamps: true, strict: true, collection: 'quizAttempts' },
)

quizAttemptSchema.path('answers').validate(
  (answers: unknown[] | null | undefined) =>
    answers === undefined || answers === null || answers.length === QUESTION_COUNT,
  'Submitted attempts must store exactly 15 answers.',
)
quizAttemptSchema.index(
  { userId: 1, plantId: 1 },
  { unique: true, partialFilterExpression: { status: 'in_progress' }, name: 'active_user_plant_unique' },
)
quizAttemptSchema.index({ status: 1, expiresAt: 1 }, { name: 'status_expiry' })
quizAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 7_776_000, name: 'expiry_ttl' })
configureSafeJson(quizAttemptSchema)

export type QuizAttemptDocument = InferSchemaType<typeof quizAttemptSchema>
export const QuizAttemptModel =
  (mongoose.models.QuizAttempt as Model<QuizAttemptDocument> | undefined) ??
  model<QuizAttemptDocument>('QuizAttempt', quizAttemptSchema)
