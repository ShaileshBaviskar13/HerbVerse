import type { RateLimitInfo } from 'express-rate-limit'

declare global {
  namespace Express {
    interface Request {
      requestId: string
      auth?: { userId: string; role: 'user' | 'admin' }
      rateLimit?: RateLimitInfo
    }
  }
}

export {}
