import type { Request, Response } from 'express'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { authenticatedUserId } from '../../middleware/auth.js'
import { authFailureSlowdown, authRateLimit, refreshRateLimit } from '../../middleware/rate-limit.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { AppError } from '../../utils/app-error.js'
import { objectSchema, parseInput, sendData } from '../../utils/validation.js'
import {
  deleteCurrentUser,
  findCurrentUser,
  login,
  register,
  revokeRefreshToken,
  rotateRefreshToken,
  updateCurrentUser,
} from './auth.service.js'

const emailSchema = z.string().email().trim().toLowerCase().max(254)
const passwordSchema = z.string().min(10).max(128)
const nameSchema = z.string().transform((value) => value.replace(/[\u0000-\u001f\u007f]/g, '').trim()).pipe(z.string().min(2).max(40))
const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: nameSchema,
}).strict()
const loginSchema = z.object({ email: emailSchema, password: passwordSchema }).strict()
const updateSchema = z.object({
  displayName: nameSchema.optional(),
  theme: z.enum(['dark', 'light']).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required.')
const deleteSchema = z.object({ password: passwordSchema }).strict()

const cookiePath = '/api/v1/auth'

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAMESITE,
    path: cookiePath,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  } as const
}

function setRefreshCookie(response: Response, token: string): void {
  response.cookie('hv_refresh', token, {
    ...cookieOptions(),
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  })
}

function clearRefreshCookie(response: Response): void {
  response.clearCookie('hv_refresh', cookieOptions())
}

function requestMetadata(request: Request) {
  return {
    ip: (request.ip ?? request.socket.remoteAddress ?? '').slice(0, 45),
    userAgent: (request.get('user-agent') ?? '').slice(0, 256),
  }
}

function requireCookieCsrf(request: Request): void {
  const origin = request.get('origin')
  if (
    request.get('x-requested-with') !== 'herbverse' ||
    !origin ||
    !env.corsOrigins.includes(origin)
  ) {
    throw new AppError(403, 'FORBIDDEN', 'The request origin could not be verified.')
  }
}

export const registerHandler = [
  authRateLimit,
  authFailureSlowdown,
  asyncHandler(async (request, response) => {
    const body = parseInput(registerSchema, request.body)
    const tokens = await register({ ...body, ...requestMetadata(request) })
    setRefreshCookie(response, tokens.refreshToken)
    sendData(response, 201, {
      user: tokens.user,
      accessToken: tokens.accessToken,
    })
  }),
]

export const loginHandler = [
  authRateLimit,
  authFailureSlowdown,
  asyncHandler(async (request, response) => {
    const body = parseInput(loginSchema, request.body)
    const tokens = await login({ ...body, ...requestMetadata(request) })
    setRefreshCookie(response, tokens.refreshToken)
    sendData(response, 200, { user: tokens.user, accessToken: tokens.accessToken })
  }),
]

export const refreshHandler = [
  refreshRateLimit,
  asyncHandler(async (request, response) => {
    parseInput(objectSchema, request.body ?? {})
    requireCookieCsrf(request)
    const rawToken: unknown = request.cookies?.hv_refresh
    if (typeof rawToken !== 'string') {
      clearRefreshCookie(response)
      throw new AppError(401, 'INVALID_REFRESH', 'Your session has expired.')
    }

    const result = await rotateRefreshToken(rawToken, requestMetadata(request))
    if (result.status !== 'ok') {
      clearRefreshCookie(response)
      throw new AppError(401, 'INVALID_REFRESH', 'Your session has expired.')
    }
    setRefreshCookie(response, result.tokens.refreshToken)
    sendData(response, 200, { accessToken: result.tokens.accessToken })
  }),
]

export const logoutHandler = asyncHandler(async (request, response) => {
  parseInput(objectSchema, request.body ?? {})
  requireCookieCsrf(request)
  const rawToken: unknown = request.cookies?.hv_refresh
  await revokeRefreshToken(typeof rawToken === 'string' ? rawToken : undefined)
  clearRefreshCookie(response)
  response.status(204).end()
})

export const getMeHandler = asyncHandler(async (request, response) => {
  const user = await findCurrentUser(authenticatedUserId(request))
  sendData(response, 200, { user })
})

export const patchMeHandler = asyncHandler(async (request, response) => {
  const body = parseInput(updateSchema, request.body)
  const user = await updateCurrentUser(authenticatedUserId(request), body)
  sendData(response, 200, { user })
})

export const deleteMeHandler = asyncHandler(async (request, response) => {
  const body = parseInput(deleteSchema, request.body)
  await deleteCurrentUser(authenticatedUserId(request), body.password)
  clearRefreshCookie(response)
  response.status(204).end()
})
