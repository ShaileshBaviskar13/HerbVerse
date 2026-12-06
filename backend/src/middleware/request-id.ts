import { randomUUID } from 'node:crypto'
import type { RequestHandler } from 'express'
import pino from 'pino'
import { env } from '../config/env.js'

export const logger = pino({ level: env.LOG_LEVEL, redact: ['req.headers.authorization', 'req.headers.cookie'] })

export const requestId: RequestHandler = (request, response, next) => {
  const suppliedId = request.get('x-request-id')
  request.requestId = suppliedId && /^[\w-]{1,100}$/.test(suppliedId) ? suppliedId : randomUUID()
  response.setHeader('X-Request-Id', request.requestId)
  const startedAt = Date.now()
  response.on('finish', () => {
    logger.info({
      requestId: request.requestId,
      method: request.method,
      route: request.route?.path ?? request.path,
      status: response.statusCode,
      durationMs: Date.now() - startedAt,
      userId: request.auth?.userId,
    })
  })
  next()
}
