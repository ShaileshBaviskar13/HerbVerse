import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error-handler.js'
import { globalRateLimit } from './middleware/rate-limit.js'
import { notFound } from './middleware/not-found.js'
import { requestId } from './middleware/request-id.js'
import { authRouter, meRouter } from './modules/auth/auth.routes.js'
import { plantRouter, gardenRouter } from './modules/plants/plant.routes.js'
import { gameRouter } from './modules/progress/progress.routes.js'
import { quizRouter } from './modules/quiz/quiz.routes.js'
import { pingDatabase } from './db/connection.js'
import { AppError } from './utils/app-error.js'

export function createApp() {
  const app = express()
  if (env.TRUST_PROXY !== undefined) app.set('trust proxy', env.TRUST_PROXY)
  app.disable('x-powered-by')
  app.use(requestId)
  app.use(helmet())
  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) return callback(null, true)
      callback(new AppError(403, 'FORBIDDEN', 'The request origin is not allowed.'))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Requested-With'],
    maxAge: 600,
  }))
  app.use(express.json({ limit: '100kb', type: 'application/json' }))
  app.use((request, _response, next) => {
    if (Object.keys(request.query).length > 0) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Query parameters are not supported.'))
    }
    next()
  })
  app.use((request, _response, next) => {
    const bodyAllowedToBeEmpty = request.path === '/api/v1/auth/refresh' || request.path === '/api/v1/auth/logout'
    const hasBody =
      Number(request.headers['content-length'] ?? 0) > 0 ||
      request.headers['transfer-encoding'] !== undefined
    if (
      ['POST', 'PUT', 'PATCH'].includes(request.method) &&
      !bodyAllowedToBeEmpty &&
      hasBody &&
      !request.is('application/json')
    ) {
      return next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Request body must use application/json.'))
    }
    next()
  })
  app.use(cookieParser())
  app.use(globalRateLimit)

  const health = (_request: express.Request, response: express.Response, next: express.NextFunction) => {
    void pingDatabase().then(
      () => response.status(200).json({ data: { status: 'ok', db: 'up' } }),
      next,
    )
  }
  app.get('/health', health)
  const api = express.Router()
  api.get('/health', health)
  api.use('/auth', authRouter)
  api.use('/me', meRouter)
  api.use('/', plantRouter)
  api.use('/', gardenRouter)
  api.use('/', gameRouter)
  api.use('/', quizRouter)
  app.use('/api/v1', api)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
