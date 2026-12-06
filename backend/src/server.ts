import './loadEnv.js'

const { createApp } = await import('./app.js')
const { closeDatabase, connectDatabase } = await import('./db/connection.js')
const { env } = await import('./config/env.js')
const { logger } = await import('./middleware/request-id.js')

await connectDatabase()
const app = createApp()
const server = app.listen(env.PORT, () => logger.info({ port: env.PORT }, 'HerbVerse API listening'))

let isShuttingDown = false
async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return
  isShuttingDown = true
  logger.info({ signal }, 'Shutting down')
  const timeout = setTimeout(() => {
    logger.error('Graceful shutdown timed out')
    process.exitCode = 1
    server.closeAllConnections()
  }, 10_000)
  timeout.unref()
  server.close(async (error) => {
    if (error) logger.error({ errorName: error.name }, 'HTTP server close failed')
    await closeDatabase()
    clearTimeout(timeout)
  })
}

process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))
