import type { ErrorRequestHandler } from 'express'
import mongoose from 'mongoose'
import { logger } from './request-id.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/app-error.js'

function isMongoUnavailable(error: unknown): boolean {
  return (
    error instanceof mongoose.Error.MongooseServerSelectionError ||
    (error instanceof Error && ['MongoNetworkError', 'MongoServerSelectionError'].includes(error.name))
  )
}

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, next) => {
  if (response.headersSent) return next(error)

  let appError: AppError
  if (error instanceof AppError) {
    appError = error
  } else if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    appError = new AppError(400, 'VALIDATION_ERROR', 'Request validation failed.')
  } else if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000 &&
    'keyPattern' in error &&
    typeof error.keyPattern === 'object' &&
    error.keyPattern !== null &&
    'email' in error.keyPattern
  ) {
    appError = new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.')
  } else if (isMongoUnavailable(error)) {
    appError = new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.')
  } else if (error instanceof SyntaxError && 'body' in error) {
    appError = new AppError(400, 'VALIDATION_ERROR', 'Request body must be valid JSON.')
  } else if (typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.too.large') {
    appError = new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body exceeds 100 KB.')
  } else if (typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.parse.failed') {
    appError = new AppError(400, 'VALIDATION_ERROR', 'Request body must be valid JSON.')
  } else {
    appError = new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.')
  }

  if (appError.status >= 500 && !(error instanceof AppError)) {
    logger.error({
      requestId: request.requestId,
      code: appError.code,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    })
  }

  response.setHeader('Cache-Control', 'no-store')
  response.status(appError.status).json({
    error: {
      code: appError.code,
      message: env.isProduction && appError.status === 500 ? 'An unexpected error occurred.' : appError.message,
      details: appError.details,
    },
  })
}
