import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import type { RequestHandler } from 'express'
import { AppError } from '../utils/app-error.js'

export const globalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (request) => request.path === '/health' || request.path === '/api/v1/health',
  handler: (_request, _response, next) => next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Try again later.')),
})

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (request) => {
    const body: unknown = request.body
    const email =
      typeof body === 'object' &&
      body !== null &&
      'email' in body &&
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : 'invalid-email'
    const ip = request.ip ?? request.socket.remoteAddress ?? 'unknown'
    return `${ipKeyGenerator(ip)}:${email}`
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (_request, _response, next) => next(new AppError(429, 'RATE_LIMITED', 'Too many authentication attempts.')),
})

export const authFailureSlowdown: RequestHandler = (request, _response, next) => {
  const failures = request.rateLimit?.used ?? 1
  const delayMs = Math.min(2_000, Math.max(0, failures - 4) * 250)
  if (delayMs === 0) return next()
  setTimeout(next, delayMs)
}

export const refreshRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, _response, next) => next(new AppError(429, 'RATE_LIMITED', 'Too many refresh requests.')),
})

export const attemptRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  keyGenerator: (request) => request.auth?.userId ?? 'unauthenticated',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, _response, next) => next(new AppError(429, 'RATE_LIMITED', 'Too many quiz attempts.')),
})
