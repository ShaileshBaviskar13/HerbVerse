import { createRequire } from 'node:module'
import mongoose from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const origin = 'http://localhost:8443'
const testPassword = 'correct-horse-battery'
const testEmail = 'asha@example.test'

let app: ReturnType<(typeof import('../src/app.js'))['createApp']>
let mongo: Awaited<ReturnType<(typeof import('mongodb-memory-server'))['MongoMemoryReplSet']['create']>>
let PlantModel: typeof import('../src/modules/plants/plant.model.js')['PlantModel']
let QuizQuestionModel: typeof import('../src/modules/plants/quiz-question.model.js')['QuizQuestionModel']
let migration: { up(database: NonNullable<typeof mongoose.connection.db>, client: mongoose.mongo.MongoClient): Promise<void> }

function cookieFrom(response: { headers: Record<string, unknown> }): string {
  const cookies = response.headers['set-cookie']
  if (!Array.isArray(cookies)) throw new Error('Expected an authentication cookie.')
  const cookie = cookies.find((value): value is string => typeof value === 'string' && value.startsWith('hv_refresh='))
  if (!cookie) throw new Error('Expected the refresh cookie.')
  const tokenCookie = cookie.split(';', 1)[0]
  if (!tokenCookie) throw new Error('The refresh cookie is malformed.')
  return tokenCookie
}

async function register(email = testEmail) {
  return request(app)
    .post('/api/v1/auth/register')
    .set('Origin', origin)
    .send({ email, password: testPassword, displayName: 'Asha' })
}

async function seedPlayablePlant(): Promise<void> {
  await PlantModel.create({
    _id: 1,
    slug: 'test-plant',
    name: 'Test Plant',
    scientificName: 'Herba testus',
    family: 'Testaceae',
    category: 'Test',
    habitat: 'Test habitat',
    description: 'Test description',
    uses: ['one', 'two', 'three', 'four', 'five'],
    anatomy: [
      { part: 'Root', emoji: '🌱', description: 'Test root', color: '#123456' },
      { part: 'Leaf', emoji: '🍃', description: 'Test leaf', color: '#234567' },
      { part: 'Stem', emoji: '🌿', description: 'Test stem', color: '#345678' },
      { part: 'Flower', emoji: '🌸', description: 'Test flower', color: '#456789' },
      { part: 'Seed', emoji: '🫘', description: 'Test seed', color: '#567890' },
    ],
    icon: '🌿',
    accentColor: '#5adc9a',
    cardGradient: 'linear-gradient(135deg, #123456, #234567)',
    gardenX: 20,
    gardenY: 30,
    isPublished: true,
  })
  await QuizQuestionModel.create(
    Array.from({ length: 15 }, (_, index) => ({
      plantId: 1,
      position: index + 1,
      prompt: `Question ${index + 1}?`,
      options: [
        { text: 'Correct', isCorrect: true },
        { text: 'Wrong one', isCorrect: false },
        { text: 'Wrong two', isCorrect: false },
        { text: 'Wrong three', isCorrect: false },
      ],
      isActive: true,
    })),
  )
}

beforeAll(async () => {
  process.env.MONGOMS_VERSION = '7.0.14'
  mongo = await (await import('mongodb-memory-server')).MongoMemoryReplSet.create({
    binary: { version: '7.0.14' },
    replSet: { count: 1 },
  })
  process.env.NODE_ENV = 'test'
  process.env.PORT = '4000'
  process.env.MONGODB_URI = mongo.getUri()
  process.env.MONGODB_DB_NAME = 'herbverse_test'
  process.env.JWT_ACCESS_SECRET = 'test-secret-with-more-than-thirty-two-characters'
  process.env.JWT_ISSUER = 'herbverse-api-test'
  process.env.JWT_AUDIENCE = 'herbverse-spa-test'
  process.env.ACCESS_TOKEN_TTL = '15m'
  process.env.REFRESH_TOKEN_TTL_DAYS = '30'
  process.env.COOKIE_SECURE = 'false'
  process.env.COOKIE_SAMESITE = 'lax'
  process.env.CORS_ORIGINS = origin
  process.env.LOG_LEVEL = 'silent'

  const [appModule, connection, plantModule, questionModule] = await Promise.all([
    import('../src/app.js'),
    import('../src/db/connection.js'),
    import('../src/modules/plants/plant.model.js'),
    import('../src/modules/plants/quiz-question.model.js'),
  ])
  app = appModule.createApp()
  PlantModel = plantModule.PlantModel
  QuizQuestionModel = questionModule.QuizQuestionModel
  await connection.connectDatabase()
  const database = mongoose.connection.db
  if (!database) throw new Error('The in-memory MongoDB database did not connect.')
  migration = require('../migrations/20261206000000-initial-schema.cjs')
  await migration.up(database, mongoose.connection.getClient())
}, 600_000)

beforeEach(async () => {
  const database = mongoose.connection.db
  if (!database) throw new Error('The in-memory MongoDB database is unavailable.')
  const collections = await database.listCollections().toArray()
  await Promise.all(collections.map(({ name }) => database.collection(name).deleteMany({})))
})

afterAll(async () => {
  await mongoose.disconnect()
  await mongo?.stop()
})

describe('API integration', () => {
  it('applies database indexes and server-side validators', async () => {
    const database = mongoose.connection.db
    if (!database) throw new Error('The in-memory MongoDB database is unavailable.')
    const questionIndexes = await database.collection('quizQuestions').indexes()
    const activePositionIndex = questionIndexes.find((index) => index.name === 'active_plant_position_unique')
    expect(activePositionIndex?.unique).toBe(true)
    expect(activePositionIndex?.partialFilterExpression).toEqual({ isActive: true })

    await expect(database.collection<{ _id: number }>('plants').insertOne({ _id: 51 })).rejects.toMatchObject({ code: 121 })
  })

  it('caches public plant content and returns only the documented fields', async () => {
    await seedPlayablePlant()
    const response = await request(app).get('/api/v1/plants/1')

    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('public, max-age=300')
    expect(response.body.data).toMatchObject({ id: 1, name: 'Test Plant', anatomy: expect.any(Array) })
    expect(response.body.data.slug).toBeUndefined()
    expect(response.body.data.isPublished).toBeUndefined()
  })

  it('rejects operator objects as primitive registration fields', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .set('Origin', origin)
      .send({ email: { $gt: '' }, password: testPassword, displayName: 'Asha' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('rejects unsupported query parameters and request content types', async () => {
    const query = await request(app).get('/api/v1/plants?filter[$gt]=x')
    expect(query.status).toBe(400)
    expect(query.body.error.code).toBe('VALIDATION_ERROR')

    const contentType = await request(app)
      .post('/api/v1/auth/register')
      .set('Origin', origin)
      .set('Content-Type', 'text/plain')
      .send('not-json')
    expect(contentType.status).toBe(415)
    expect(contentType.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE')
  })

  it('locks levels after the user’s unlocked progression', async () => {
    const registered = await register()
    const response = await request(app)
      .post('/api/v1/levels/2/attempts')
      .set('Authorization', `Bearer ${registered.body.data.accessToken}`)
      .send({})

    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('LEVEL_LOCKED')
  })

  it('registers atomically and returns a user game state', async () => {
    const response = await register()
    expect(response.status).toBe(201)
    expect(response.body.data.user).toMatchObject({ email: testEmail, displayName: 'Asha', role: 'user' })
    expect(response.body.data.user.passwordHash).toBeUndefined()
    expect(response.headers['set-cookie']).toBeDefined()

    const gameState = await request(app)
      .get('/api/v1/me/game-state')
      .set('Authorization', `Bearer ${response.body.data.accessToken}`)
    expect(gameState.status).toBe(200)
    expect(gameState.body.data.levels).toHaveLength(50)
    expect(gameState.body.data.levels[0]).toMatchObject({ id: 1, unlocked: true, completed: false })
    expect(gameState.body.data.levels[1].unlocked).toBe(false)
  })

  it('keeps answer keys private, grades once, updates progress and rejects a duplicate submit', async () => {
    const auth = await register()
    const accessToken = auth.body.data.accessToken as string
    await seedPlayablePlant()

    const started = await request(app)
      .post('/api/v1/levels/1/attempts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({})
    expect(started.status).toBe(201)
    const attempt = started.body.data
    expect(attempt.questions).toHaveLength(15)
    expect(JSON.stringify(attempt)).not.toContain('isCorrect')

    const questions = await QuizQuestionModel.find({ plantId: 1 }).select('+options.isCorrect').lean()
    const answers = attempt.questions.map((question: { id: string }) => {
      const source = questions.find((item) => item._id.toString() === question.id)
      const correct = source?.options.find((option) => option.isCorrect)
      if (!correct) throw new Error('The seeded question is missing a correct answer.')
      return { questionId: question.id, optionId: correct._id.toString() }
    })
    const submitted = await request(app)
      .post(`/api/v1/attempts/${attempt.attemptId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ answers })

    expect(submitted.status).toBe(200)
    expect(submitted.body.data.result).toMatchObject({ score: 30, correctCount: 15, stars: 3, passed: true, nextLevelUnlocked: true })
    expect(submitted.body.data.review).toHaveLength(15)
    expect(submitted.body.data.review.every((answer: { isCorrect: boolean }) => answer.isCorrect)).toBe(true)

    const duplicate = await request(app)
      .post(`/api/v1/attempts/${attempt.attemptId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ answers })
    expect(duplicate.status).toBe(409)
    expect(duplicate.body.error.code).toBe('ATTEMPT_ALREADY_SUBMITTED')

    const retry = await request(app)
      .post('/api/v1/levels/1/attempts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({})
    const failedAnswers = retry.body.data.questions.map((question: { id: string }) => ({
      questionId: question.id,
      optionId: null,
    }))
    const failed = await request(app)
      .post(`/api/v1/attempts/${retry.body.data.attemptId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ answers: failedAnswers })
    expect(failed.status).toBe(200)
    expect(failed.body.data.result.score).toBe(0)

    const state = await request(app)
      .get('/api/v1/me/game-state')
      .set('Authorization', `Bearer ${accessToken}`)
    expect(state.body.data.levels[0]).toMatchObject({ completed: true, stars: 3, bestScore: 30 })
    expect(state.body.data.levels[1].unlocked).toBe(true)
    expect(state.body.data.levels[2].unlocked).toBe(false)
  })

  it('imports only unlocked legacy progress once', async () => {
    const registered = await register()
    const accessToken = registered.body.data.accessToken as string
    const lockedPayload = await request(app)
      .post('/api/v1/me/progress/import')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ levels: [{ id: 1, completed: true, stars: 3, bestScore: 30 }, { id: 3, completed: false, stars: 0, bestScore: 0 }] })
    expect(lockedPayload.status).toBe(400)
    expect(lockedPayload.body.error.code).toBe('INCONSISTENT_PROGRESS')

    const imported = await request(app)
      .post('/api/v1/me/progress/import')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ levels: [{ id: 1, completed: true, stars: 3, bestScore: 30 }, { id: 2, completed: false, stars: 0, bestScore: 0 }] })
    expect(imported.status).toBe(200)
    expect(imported.body.data.levels[1].unlocked).toBe(true)
    expect(imported.body.data.levels[2].unlocked).toBe(false)

    const repeated = await request(app)
      .post('/api/v1/me/progress/import')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ levels: [{ id: 1, completed: true, stars: 3, bestScore: 30 }] })
    expect(repeated.status).toBe(409)
    expect(repeated.body.error.code).toBe('ALREADY_IMPORTED')
  })

  it('records each garden plant only once', async () => {
    const registered = await register()
    await seedPlayablePlant()
    const accessToken = registered.body.data.accessToken as string

    const first = await request(app)
      .post('/api/v1/garden/discoveries')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ plantId: 1 })
    const repeated = await request(app)
      .post('/api/v1/garden/discoveries')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ plantId: 1 })

    expect(first.body.data).toMatchObject({ plantId: 1, alreadyDiscovered: false, gardenDiscoveries: 1 })
    expect(repeated.body.data).toMatchObject({ plantId: 1, alreadyDiscovered: true, gardenDiscoveries: 1 })
  })

  it('hides another user’s attempt and reports an expired attempt as gone', async () => {
    const owner = await register('owner@example.test')
    const other = await register('other@example.test')
    await seedPlayablePlant()

    const started = await request(app)
      .post('/api/v1/levels/1/attempts')
      .set('Authorization', `Bearer ${owner.body.data.accessToken}`)
      .send({})
    const attemptId = started.body.data.attemptId as string

    const foreign = await request(app)
      .get(`/api/v1/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${other.body.data.accessToken}`)
    expect(foreign.status).toBe(404)

    await mongoose.connection.collection('quizAttempts').updateOne(
      { _id: new mongoose.Types.ObjectId(attemptId) },
      { $set: { expiresAt: new Date(Date.now() - 1) } },
    )
    const expired = await request(app)
      .get(`/api/v1/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${owner.body.data.accessToken}`)
    expect(expired.status).toBe(410)
    expect(expired.body.error.code).toBe('ATTEMPT_EXPIRED')
  })

  it('rotates refresh tokens and revokes their family when a revoked token is reused', async () => {
    const registered = await register()
    const originalCookie = cookieFrom(registered)
    const rotated = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-Requested-With', 'herbverse')
      .set('Cookie', originalCookie)
    expect(rotated.status).toBe(200)
    const rotatedCookie = cookieFrom(rotated)
    expect(rotated.body.data.accessToken).toBeTypeOf('string')

    const reuse = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-Requested-With', 'herbverse')
      .set('Cookie', originalCookie)
    expect(reuse.status).toBe(401)
    expect(reuse.body.error.code).toBe('INVALID_REFRESH')

    const revokedSuccessor = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', origin)
      .set('X-Requested-With', 'herbverse')
      .set('Cookie', rotatedCookie)
    expect(revokedSuccessor.status).toBe(401)
  })

  it('rate-limits repeated failed authentication attempts', async () => {
    await register('limited@example.test')
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const failedLogin = await request(app)
        .post('/api/v1/auth/login')
        .set('Origin', origin)
        .send({ email: 'limited@example.test', password: 'wrong-password-123' })
      expect(failedLogin.status).toBe(401)
    }

    const limited = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', origin)
      .send({ email: 'limited@example.test', password: 'wrong-password-123' })
    expect(limited.status).toBe(429)
    expect(limited.body.error.code).toBe('RATE_LIMITED')
  }, 15_000)
})
