import type { RequestHandler } from 'express'
import { AppError } from '../utils/app-error.js'

export function requireRole(role: 'admin'): RequestHandler {
  return (request, _response, next) => {
    if (request.auth?.role !== role) return next(new AppError(403, 'FORBIDDEN', 'You are not allowed to perform this action.'))
    next()
  }
}
