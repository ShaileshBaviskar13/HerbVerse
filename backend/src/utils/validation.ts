import type { Response } from 'express'
import { z, ZodError, type ZodType } from 'zod'
import { AppError } from './app-error.js'

export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (!result.success) throw validationError(result.error)
  return result.data
}

export function validationError(error: ZodError): AppError {
  return new AppError(
    400,
    'VALIDATION_ERROR',
    'Request validation failed.',
    error.issues.map((issue) => ({
      path: issue.path.reduce<string>((path, segment) => {
        if (typeof segment === 'number') return `${path}[${segment}]`
        return path ? `${path}.${String(segment)}` : String(segment)
      }, ''),
      message: issue.message,
    })),
  )
}

export function sendData(
  response: Response,
  status: number,
  data: unknown,
  cacheControl = 'no-store',
): void {
  response.setHeader('Cache-Control', cacheControl)
  response.status(status).json({ data })
}

export const objectSchema = z.object({}).strict()
