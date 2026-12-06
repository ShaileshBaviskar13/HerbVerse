import { z } from 'zod'
import { QUESTION_COUNT } from '../../config/gameRules.js'
import { attemptRateLimit } from '../../middleware/rate-limit.js'
import { authenticatedUserId } from '../../middleware/auth.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { objectIdSchema } from '../../utils/object-id.js'
import { AppError } from '../../utils/app-error.js'
import { objectSchema, parseInput, sendData } from '../../utils/validation.js'
import { getAttempt, startAttempt, submitAttempt } from './quiz.service.js'

const plantIdSchema = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(50))
const attemptIdSchema = objectIdSchema
const answerSchema = z.object({
  questionId: objectIdSchema,
  optionId: objectIdSchema.nullable(),
}).strict()
const submitSchema = z.object({ answers: z.array(answerSchema).length(QUESTION_COUNT) }).strict()

function parsePathId(schema: typeof plantIdSchema | typeof attemptIdSchema, value: unknown): number | string {
  const result = schema.safeParse(value)
  if (!result.success) throw new AppError(400, 'VALIDATION_ERROR', 'The path id is invalid.')
  return result.data
}

export const startAttemptHandler = [
  attemptRateLimit,
  asyncHandler(async (request, response) => {
    parseInput(objectSchema, request.body ?? {})
    const plantId = parsePathId(plantIdSchema, request.params.plantId)
    if (typeof plantId !== 'number') throw new AppError(400, 'VALIDATION_ERROR', 'Plant id is invalid.')
    const result = await startAttempt(authenticatedUserId(request), plantId)
    sendData(response, result.status, result.data)
  }),
]

export const getAttemptHandler = asyncHandler(async (request, response) => {
  const attemptId = parsePathId(attemptIdSchema, request.params.attemptId)
  if (typeof attemptId !== 'string') throw new AppError(400, 'VALIDATION_ERROR', 'Attempt id is invalid.')
  const data = await getAttempt(authenticatedUserId(request), attemptId)
  sendData(response, 200, data)
})

export const submitAttemptHandler = asyncHandler(async (request, response) => {
  const attemptId = parsePathId(attemptIdSchema, request.params.attemptId)
  if (typeof attemptId !== 'string') throw new AppError(400, 'VALIDATION_ERROR', 'Attempt id is invalid.')
  const body = parseInput(submitSchema, request.body)
  const answers = body.answers.map(({ questionId, optionId }) => ({ questionId, optionId }))
  const data = await submitAttempt(authenticatedUserId(request), attemptId, answers)
  sendData(response, 200, data)
})
