import mongoose, { Types } from 'mongoose'
import {
  ATTEMPT_TTL_MS,
  LEVEL_COUNT,
  MAX_SCORE,
  PASS_SCORE,
  POINTS_PER_CORRECT,
  QUESTION_COUNT,
  starsForScore,
} from '../../config/gameRules.js'
import { AppError } from '../../utils/app-error.js'
import { shuffle } from '../../utils/shuffle.js'
import { PlantModel } from '../plants/plant.model.js'
import { QuizQuestionModel } from '../plants/quiz-question.model.js'
import { UserProgressModel } from '../progress/user-progress.model.js'
import { buildGameState, gameStateFromProgress, newAchievementIds, type GameState } from '../progress/progress.service.js'
import { QuizAttemptModel } from './quiz-attempt.model.js'

interface PublicOption {
  id: string
  text: string
}

interface PublicQuestion {
  id: string
  prompt: string
  options: PublicOption[]
}

function isDuplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000
}

async function attemptQuestions(attempt: {
  questions: { questionId: Types.ObjectId; optionOrder: Types.ObjectId[] }[]
}): Promise<PublicQuestion[]> {
  const ids = attempt.questions.map((question) => question.questionId)
  const records = await QuizQuestionModel.find({ _id: mongoose.trusted({ $in: ids }) })
    .select('prompt options._id options.text')
    .lean()
  if (records.length !== ids.length) {
    throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz content changed while this attempt was in progress.')
  }
  const byId = new Map(records.map((record) => [record._id.toString(), record]))
  return attempt.questions.map((item) => {
    const record = byId.get(item.questionId.toString())
    if (!record) throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz content changed while this attempt was in progress.')
    const options = new Map(record.options.map((option) => [option._id.toString(), option.text]))
    const orderedOptions = item.optionOrder.map((optionId) => {
      const text = options.get(optionId.toString())
      if (text === undefined) {
        throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz options changed while this attempt was in progress.')
      }
      return { id: optionId.toString(), text }
    })
    return {
      id: item.questionId.toString(),
      prompt: record.prompt,
      options: orderedOptions,
    }
  })
}

async function viewAttempt(attempt: {
  _id: Types.ObjectId
  plantId: number
  expiresAt: Date
  questions: { questionId: Types.ObjectId; optionOrder: Types.ObjectId[] }[]
}) {
  return {
    attemptId: attempt._id.toString(),
    plantId: attempt.plantId,
    expiresAt: attempt.expiresAt.toISOString(),
    questions: await attemptQuestions(attempt),
  }
}

export async function startAttempt(userId: string, plantId: number) {
  const progress = await UserProgressModel.findOne(
    { userId, [`levels.${plantId}`]: mongoose.trusted({ $exists: true }) },
  ).select('_id').lean()
  if (!progress) throw new AppError(403, 'LEVEL_LOCKED', 'Complete the previous level first.')

  const plant = await PlantModel.findOne({ _id: plantId, isPublished: true }).select('_id').lean()
  if (!plant) throw new AppError(404, 'NOT_FOUND', 'Plant not found.')

  const now = new Date()
  await QuizAttemptModel.updateOne(
    { userId, plantId, status: 'in_progress', expiresAt: mongoose.trusted({ $lte: now }) },
    { $set: { status: 'expired' } },
  )
  const existing = await QuizAttemptModel.findOne(
    { userId, plantId, status: 'in_progress', expiresAt: mongoose.trusted({ $gt: now }) },
  )
  if (existing) return { status: 200 as const, data: { ...(await viewAttempt(existing)), resumed: true } }

  const questions = await QuizQuestionModel.find({ plantId, isActive: true })
    .sort({ position: 1 })
    .select('+options.isCorrect')
  const isPlayable = questions.length === QUESTION_COUNT &&
    questions.every((question, index) =>
      question.position === index + 1 &&
      question.options.length === 4 &&
      question.options.filter((option) => option.isCorrect).length === 1,
    )
  if (!isPlayable) throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'This plant is not ready for a quiz.')

  const shuffledQuestions = shuffle(questions)
  const attemptData = {
    userId,
    plantId,
    status: 'in_progress' as const,
    questions: shuffledQuestions.map((question) => ({
      questionId: question._id,
      optionOrder: shuffle(question.options.map((option) => option._id)),
    })),
    startedAt: now,
    expiresAt: new Date(now.getTime() + ATTEMPT_TTL_MS),
  }

  try {
    const [attempt] = await QuizAttemptModel.create([attemptData])
    if (!attempt) throw new Error('Attempt creation returned no document')
    return { status: 201 as const, data: { ...(await viewAttempt(attempt)), resumed: false } }
  } catch (error) {
    if (!isDuplicateKey(error)) throw error
    const racedAttempt = await QuizAttemptModel.findOne(
      { userId, plantId, status: 'in_progress', expiresAt: mongoose.trusted({ $gt: new Date() }) },
    )
    if (!racedAttempt) throw error
    return { status: 200 as const, data: { ...(await viewAttempt(racedAttempt)), resumed: true } }
  }
}

export interface SubmittedAnswer {
  questionId: string
  optionId: string | null
}

function pointsFor(isCorrect: boolean): number {
  return isCorrect ? POINTS_PER_CORRECT : 0
}

async function formatSubmission(userId: string, attempt: {
  _id: Types.ObjectId
  plantId: number
  questions: { questionId: Types.ObjectId; optionOrder: Types.ObjectId[] }[]
  answers?: { questionId: Types.ObjectId; selectedOptionId?: Types.ObjectId | null; isCorrect: boolean }[] | null
  score?: number | null
  correctCount?: number | null
  stars?: number | null
}, nextAchievements: string[] = []) {
  if (
    !attempt.answers ||
    attempt.answers.length !== QUESTION_COUNT ||
    attempt.score === null ||
    attempt.score === undefined ||
    attempt.correctCount === null ||
    attempt.correctCount === undefined ||
    attempt.stars === null ||
    attempt.stars === undefined
  ) {
    throw new Error('Submitted quiz attempt is incomplete.')
  }
  const questionIds = attempt.questions.map(({ questionId }) => questionId)
  const questionRecords = await QuizQuestionModel.find({ _id: mongoose.trusted({ $in: questionIds }) })
    .select('+options.isCorrect')
    .lean()
  if (questionRecords.length !== questionIds.length) {
    throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz content changed while this attempt was in progress.')
  }
  const byQuestionId = new Map(questionRecords.map((question) => [question._id.toString(), question]))
  const answers = new Map((attempt.answers ?? []).map((answer) => [answer.questionId.toString(), answer]))
  const review = attempt.questions.map(({ questionId }) => {
    const question = byQuestionId.get(questionId.toString())
    const answer = answers.get(questionId.toString())
    if (!question) throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz content changed while this attempt was in progress.')
    const correct = question.options.find((option) => option.isCorrect)
    if (!correct) throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz content is incomplete.')
    const selected = answer?.selectedOptionId
      ? question.options.find((option) => option._id.equals(answer.selectedOptionId))
      : undefined
    if (answer?.selectedOptionId && !selected) {
      throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz options changed while this attempt was in progress.')
    }
    const isCorrect = answer?.isCorrect ?? false
    return {
      questionId: questionId.toString(),
      prompt: question.prompt,
      selectedOptionId: answer?.selectedOptionId?.toString() ?? null,
      selectedText: selected?.text ?? null,
      correctOptionId: correct._id.toString(),
      correctText: correct.text,
      isCorrect,
      points: pointsFor(isCorrect),
    }
  })
  const score = attempt.score ?? 0
  const correctCount = attempt.correctCount ?? 0
  const stars = attempt.stars ?? 0
  const state = await buildGameState(userId)
  const level = state.levels[attempt.plantId - 1]
  return {
    result: {
      score,
      maxScore: MAX_SCORE,
      correctCount,
      incorrectCount: QUESTION_COUNT - correctCount,
      percentage: Math.round((score / MAX_SCORE) * 100),
      passed: score >= PASS_SCORE,
      stars,
      nextLevelUnlocked: attempt.plantId >= LEVEL_COUNT ? false : state.levels[attempt.plantId]?.unlocked ?? false,
    },
    review,
    progress: {
      level,
      totalStars: state.totalStars,
      plantsDiscovered: state.plantsDiscovered,
      rank: state.rank,
      completionPct: state.completionPct,
    },
    newAchievements: nextAchievements,
  }
}

export async function getAttempt(userId: string, attemptId: string) {
  const attempt = await QuizAttemptModel.findOne({ _id: attemptId, userId })
  if (!attempt) throw new AppError(404, 'NOT_FOUND', 'Attempt not found.')
  if (attempt.status === 'in_progress' && attempt.expiresAt <= new Date()) {
    await QuizAttemptModel.updateOne(
      { _id: attempt._id, userId, status: 'in_progress', expiresAt: mongoose.trusted({ $lte: new Date() }) },
      { $set: { status: 'expired' } },
    )
    throw new AppError(410, 'ATTEMPT_EXPIRED', 'This quiz attempt has expired.')
  }
  if (attempt.status === 'expired') throw new AppError(410, 'ATTEMPT_EXPIRED', 'This quiz attempt has expired.')
  if (attempt.status === 'submitted') {
    return formatSubmission(userId, attempt)
  }
  return viewAttempt(attempt)
}

export async function submitAttempt(userId: string, attemptId: string, input: SubmittedAnswer[]) {
  const attempt = await QuizAttemptModel.findOne({ _id: attemptId, userId })
  if (!attempt) throw new AppError(404, 'NOT_FOUND', 'Attempt not found.')
  if (attempt.status === 'submitted') throw new AppError(409, 'ATTEMPT_ALREADY_SUBMITTED', 'This attempt has already been submitted.')
  if (attempt.status === 'expired' || attempt.expiresAt <= new Date()) {
    await QuizAttemptModel.updateOne({ _id: attempt._id, status: 'in_progress' }, { $set: { status: 'expired' } })
    throw new AppError(410, 'ATTEMPT_EXPIRED', 'This quiz attempt has expired.')
  }

  const expectedQuestions = new Set(attempt.questions.map(({ questionId }) => questionId.toString()))
  if (
    input.length !== QUESTION_COUNT ||
    new Set(input.map((answer) => answer.questionId)).size !== QUESTION_COUNT ||
    input.some((answer) => !expectedQuestions.has(answer.questionId))
  ) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Submit exactly one answer for every question in this attempt.')
  }

  const questionIds = attempt.questions.map(({ questionId }) => questionId)
  const questions = await QuizQuestionModel.find({ _id: mongoose.trusted({ $in: questionIds }) })
    .select('+options.isCorrect')
  const questionsById = new Map(questions.map((question) => [question._id.toString(), question]))
  const answerByQuestion = new Map(input.map((answer) => [answer.questionId, answer.optionId]))
  const answers = attempt.questions.map(({ questionId }) => {
    const question = questionsById.get(questionId.toString())
    if (!question) throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz content changed while this attempt was in progress.')
    const selectedOptionId = answerByQuestion.get(questionId.toString()) ?? null
    const selectedOption = selectedOptionId
      ? question.options.find((option) => option._id.toString() === selectedOptionId)
      : undefined
    if (selectedOptionId && !selectedOption) {
      throw new AppError(400, 'VALIDATION_ERROR', 'An answer option does not belong to its question.')
    }
    const correctOption = question.options.find((option) => option.isCorrect)
    if (!correctOption) throw new AppError(409, 'PLANT_NOT_PLAYABLE', 'Quiz content is incomplete.')
    return { questionId, selectedOptionId: selectedOption?._id ?? null, isCorrect: selectedOption?._id.equals(correctOption._id) ?? false }
  })
  const correctCount = answers.filter((answer) => answer.isCorrect).length
  const score = correctCount * POINTS_PER_CORRECT
  const stars = starsForScore(score)
  const session = await mongoose.startSession()
  let nextAchievements: string[] = []
  try {
    await session.withTransaction(async () => {
      const progressBefore = await UserProgressModel.findOne({ userId }).session(session).lean()
      if (!progressBefore) throw new AppError(404, 'NOT_FOUND', 'Progress not found.')
      const before = gameStateFromProgress(progressBefore)

      const submitted = await QuizAttemptModel.findOneAndUpdate(
        { _id: attempt._id, userId, status: 'in_progress', expiresAt: mongoose.trusted({ $gt: new Date() }) },
        { $set: { status: 'submitted', submittedAt: new Date(), score, correctCount, stars, answers } },
        { new: true, runValidators: true, session },
      )
      if (!submitted) throw new AppError(409, 'ATTEMPT_ALREADY_SUBMITTED', 'This attempt has already been submitted.')

      const progressKey = `levels.${attempt.plantId}`
      const progressUpdate = await UserProgressModel.updateOne(
        { userId },
        {
          $max: { [`${progressKey}.stars`]: stars, [`${progressKey}.bestScore`]: score },
          $inc: { [`${progressKey}.attemptsCount`]: 1 },
        },
        { runValidators: true, session },
      )
      if (progressUpdate.matchedCount !== 1) throw new AppError(404, 'NOT_FOUND', 'Progress not found.')
      if (stars > 0) {
        await UserProgressModel.updateOne(
          { userId, [`${progressKey}.firstCompletedAt`]: null },
          { $set: { [`${progressKey}.firstCompletedAt`]: new Date() } },
          { session },
        )
        if (attempt.plantId < LEVEL_COUNT) {
          const nextKey = `levels.${attempt.plantId + 1}`
          await UserProgressModel.updateOne(
            { userId, [nextKey]: mongoose.trusted({ $exists: false }) },
            { $set: { [nextKey]: { stars: 0, bestScore: 0, attemptsCount: 0, unlockedAt: new Date(), firstCompletedAt: null } } },
            { session },
          )
        }
      }

      const progressAfter = await UserProgressModel.findOne({ userId }).session(session).lean()
      if (!progressAfter) throw new AppError(404, 'NOT_FOUND', 'Progress not found.')
      nextAchievements = newAchievementIds(before, gameStateFromProgress(progressAfter))
    }, { writeConcern: { w: 'majority' } })
  } catch (error) {
    if (error instanceof AppError && error.code === 'ATTEMPT_ALREADY_SUBMITTED') {
      const latest = await QuizAttemptModel.findOne({ _id: attempt._id, userId }).select('status expiresAt')
      if (latest?.status === 'expired' || latest && latest.expiresAt <= new Date()) {
        throw new AppError(410, 'ATTEMPT_EXPIRED', 'This quiz attempt has expired.')
      }
    }
    throw error
  } finally {
    await session.endSession()
  }

  const finalAttempt = await QuizAttemptModel.findOne({ _id: attempt._id, userId })
  if (!finalAttempt) throw new AppError(404, 'NOT_FOUND', 'Attempt not found.')
  return formatSubmission(userId, finalAttempt, nextAchievements)
}
