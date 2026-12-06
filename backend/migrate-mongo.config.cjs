const { existsSync } = require('node:fs')
const { resolve } = require('node:path')

const envFile = resolve(__dirname, '.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)

const migrationUri = process.env.MONGODB_MIGRATE_URI

if (!migrationUri) {
  throw new Error('MONGODB_MIGRATE_URI is required for database migrations.')
}

module.exports = {
  mongodb: {
    url: migrationUri,
    databaseName: process.env.MONGODB_DB_NAME || 'herbverse',
    options: { serverSelectionTimeoutMS: 5000, socketTimeoutMS: 5000 },
  },
  migrationsDir: 'migrations',
  changelogCollectionName: 'changelog',
  migrationFileExtension: '.cjs',
  useFileHash: true,
}
