import '../src/loadEnv.js'
import { env } from '../src/config/env.js'
import { closeDatabase, connectDatabase } from '../src/db/connection.js'
import { hashPassword } from '../src/lib/passwords.js'
import { UserModel } from '../src/modules/users/user.model.js'
import { UserProgressModel } from '../src/modules/progress/user-progress.model.js'

const developmentLevels = [
  { id: 1, stars: 3, bestScore: 30, attemptsCount: 2 },
  { id: 2, stars: 1, bestScore: 16, attemptsCount: 1 },
  { id: 3, stars: 0, bestScore: 10, attemptsCount: 1 },
]

async function main(): Promise<void> {
  if (env.NODE_ENV !== 'development') throw new Error('Development data is only allowed in development.')
  if (!env.DEV_SEED_PASSWORD) throw new Error('DEV_SEED_PASSWORD must be configured.')
  const email = env.DEV_SEED_EMAIL ?? 'developer@example.test'
  let user = await UserModel.findOne({ email })
  if (!user) {
    user = await UserModel.create({
      email,
      passwordHash: await hashPassword(env.DEV_SEED_PASSWORD),
      displayName: 'Developer',
    })
  }
  const levels = Object.fromEntries(developmentLevels.map(({ id, ...level }) => [
    String(id),
    { ...level, unlockedAt: new Date(), firstCompletedAt: level.stars > 0 ? new Date() : null },
  ]))
  await UserProgressModel.findOneAndUpdate(
    { userId: user._id },
    { $setOnInsert: { userId: user._id, levels, gardenDiscoveries: [] } },
    { upsert: true, new: true, runValidators: true },
  )
  console.info('Development fixtures seeded.')
}

try {
  await connectDatabase({ autoIndex: false })
  await main()
} catch (error) {
  console.error('Development seed failed:', error instanceof Error ? error.message : 'Unknown error')
  process.exitCode = 1
} finally {
  await closeDatabase()
}
