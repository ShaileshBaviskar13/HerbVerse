import mongoose, { Types } from 'mongoose'
import { env } from '../../config/env.js'
import { commonPasswords } from '../../config/commonPasswords.js'
import { hashPassword, verifyPassword, dummyPasswordHash } from '../../lib/passwords.js'
import { hashToken, newRefreshToken, signAccessToken } from '../../lib/tokens.js'
import { AppError } from '../../utils/app-error.js'
import { RefreshTokenModel } from './refresh-token.model.js'
import { UserModel } from '../users/user.model.js'
import { UserProgressModel } from '../progress/user-progress.model.js'
import { QuizAttemptModel } from '../quiz/quiz-attempt.model.js'

export interface AuthUser {
  id: string
  email: string
  displayName: string
  role: 'user' | 'admin'
  theme: 'dark' | 'light'
}

export interface TokenPair {
  user: AuthUser
  accessToken: string
  refreshToken: string
}

function toAuthUser(user: {
  _id: Types.ObjectId
  email: string
  displayName: string
  role: 'user' | 'admin'
  theme: 'dark' | 'light'
}): AuthUser {
  return {
    id: user._id.toString(),
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    theme: user.theme,
  }
}

function refreshExpiry(): Date {
  return new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000)
}

async function createTokenPair(user: Parameters<typeof toAuthUser>[0], familyId: Types.ObjectId, metadata: { ip: string; userAgent: string }) {
  const rawToken = newRefreshToken()
  await RefreshTokenModel.create({
    userId: user._id,
    familyId,
    tokenHash: hashToken(rawToken),
    expiresAt: refreshExpiry(),
    ip: metadata.ip,
    userAgent: metadata.userAgent,
  })
  return { user: toAuthUser(user), accessToken: await signAccessToken(user._id.toString(), user.role), refreshToken: rawToken }
}

export async function register(input: {
  email: string
  password: string
  displayName: string
  ip: string
  userAgent: string
}): Promise<TokenPair> {
  if (commonPasswords.has(input.password.toLowerCase())) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose a less common password.')
  }

  const session = await mongoose.startSession()
  let result: TokenPair | undefined
  try {
    await session.withTransaction(async () => {
      const [user] = await UserModel.create(
        [{ email: input.email, passwordHash: await hashPassword(input.password), displayName: input.displayName }],
        { session },
      )
      if (!user) throw new Error('User creation returned no document')
      await UserProgressModel.create([{ userId: user._id, levels: { '1': { stars: 0, bestScore: 0, attemptsCount: 0 } } }], { session })
      const familyId = new Types.ObjectId()
      const rawToken = newRefreshToken()
      await RefreshTokenModel.create(
        [{
          userId: user._id,
          familyId,
          tokenHash: hashToken(rawToken),
          expiresAt: refreshExpiry(),
          ip: input.ip,
          userAgent: input.userAgent,
        }],
        { session },
      )
      result = { user: toAuthUser(user), accessToken: await signAccessToken(user._id.toString(), user.role), refreshToken: rawToken }
    })
  } finally {
    await session.endSession()
  }
  if (!result) throw new Error('Registration transaction completed without credentials')
  return result
}

export async function login(input: { email: string; password: string; ip: string; userAgent: string }): Promise<TokenPair> {
  const user = await UserModel.findOne({ email: input.email }).select('+passwordHash')
  const passwordHash = user?.passwordHash ?? (await dummyPasswordHash())
  const validPassword = await verifyPassword(passwordHash, input.password)
  if (!user || !validPassword) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
  }

  user.lastLoginAt = new Date()
  await user.save()
  return createTokenPair(user, new Types.ObjectId(), input)
}

export type RefreshResult = { status: 'ok'; tokens: TokenPair } | { status: 'invalid' | 'reused' }

export async function rotateRefreshToken(rawToken: string, metadata: { ip: string; userAgent: string }): Promise<RefreshResult> {
  const tokenHash = hashToken(rawToken)
  const session = await mongoose.startSession()
  let result: RefreshResult = { status: 'invalid' }

  try {
    await session.withTransaction(async () => {
      const stored = await RefreshTokenModel.findOne({ tokenHash }).session(session)
      if (!stored) return

      if (stored.revokedAt) {
        await RefreshTokenModel.updateMany({ familyId: stored.familyId }, { $set: { revokedAt: new Date() } }, { session })
        result = { status: 'reused' }
        return
      }

      if (stored.expiresAt <= new Date()) {
        stored.revokedAt = new Date()
        await stored.save({ session })
        result = { status: 'invalid' }
        return
      }

      const user = await UserModel.findById(stored.userId).session(session)
      if (!user) {
        stored.revokedAt = new Date()
        await stored.save({ session })
        return
      }

      const successor = newRefreshToken()
      const successorId = new Types.ObjectId()
      const revoked = await RefreshTokenModel.updateOne(
        { _id: stored._id, revokedAt: null },
        { $set: { revokedAt: new Date(), replacedById: successorId } },
        { session },
      )
      if (revoked.modifiedCount !== 1) {
        await RefreshTokenModel.updateMany({ familyId: stored.familyId }, { $set: { revokedAt: new Date() } }, { session })
        result = { status: 'reused' }
        return
      }

      await RefreshTokenModel.create(
        [{
          _id: successorId,
          userId: user._id,
          familyId: stored.familyId,
          tokenHash: hashToken(successor),
          expiresAt: refreshExpiry(),
          ip: metadata.ip,
          userAgent: metadata.userAgent,
        }],
        { session },
      )
      result = {
        status: 'ok',
        tokens: {
          user: toAuthUser(user),
          accessToken: await signAccessToken(user._id.toString(), user.role),
          refreshToken: successor,
        },
      }
    }, { writeConcern: { w: 'majority' } })
  } finally {
    await session.endSession()
  }

  return result
}

export async function revokeRefreshToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return
  await RefreshTokenModel.updateOne(
    { tokenHash: hashToken(rawToken), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  )
}

export async function findCurrentUser(userId: string): Promise<AuthUser> {
  const user = await UserModel.findById(userId)
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found.')
  return toAuthUser(user)
}

export async function updateCurrentUser(
  userId: string,
  update: { displayName?: string; theme?: 'dark' | 'light' },
): Promise<AuthUser> {
  const user = await UserModel.findByIdAndUpdate(userId, { $set: update }, { new: true, runValidators: true })
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found.')
  return toAuthUser(user)
}

export async function deleteCurrentUser(userId: string, password: string): Promise<void> {
  const user = await UserModel.findById(userId).select('+passwordHash')
  if (!user || !(await verifyPassword(user.passwordHash, password))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Password is incorrect.')
  }
  const session = await mongoose.startSession()
  try {
    await session.withTransaction(async () => {
      await Promise.all([
        UserProgressModel.deleteOne({ userId: user._id }, { session }),
        RefreshTokenModel.deleteMany({ userId: user._id }, { session }),
        QuizAttemptModel.deleteMany({ userId: user._id }, { session }),
        UserModel.deleteOne({ _id: user._id }, { session }),
      ])
    })
  } finally {
    await session.endSession()
  }
}
