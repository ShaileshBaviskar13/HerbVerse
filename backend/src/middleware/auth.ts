import type { Request, RequestHandler } from 'express'
import { AppError } from '../utils/app-error.js'
import { verifyAccessToken } from '../lib/tokens.js'

export const requireAuth: RequestHandler = (request, _response, next) => {
  const authorization = request.get('authorization')
  const token = authorization?.match(/^Bearer ([^\s]+)$/)?.[1]
  if (!token) return next(new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue.'))

  void verifyAccessToken(token).then(
    (claims) => {
      request.auth = { userId: claims.sub, role: claims.role }
      next()
    },
    () => next(new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue.')),
  )
}

export function authenticatedUserId(request: Request): string {
  if (!request.auth) throw new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue.')
  return request.auth.userId
}
