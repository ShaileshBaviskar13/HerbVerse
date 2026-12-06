import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { AppError } from '../utils/app-error.js'

mongoose.set('sanitizeFilter', true)
mongoose.set('autoCreate', false)

export async function connectDatabase(options: { autoIndex?: boolean } = {}): Promise<void> {
  mongoose.set('autoIndex', options.autoIndex ?? env.NODE_ENV === 'development')
  await mongoose.connect(env.MONGODB_URI, {
    dbName: env.MONGODB_DB_NAME,
    serverSelectionTimeoutMS: 5_000,
    socketTimeoutMS: 5_000,
    maxPoolSize: 10,
  })
}

export async function closeDatabase(): Promise<void> {
  await mongoose.disconnect()
}

export async function pingDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.')
  }
  const database = mongoose.connection.db
  if (!database) throw new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.')
  await database.command({ ping: 1, maxTimeMS: 5_000 })
}
