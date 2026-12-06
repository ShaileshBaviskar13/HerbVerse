import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().positive(),
  MONGODB_URI: z.string().min(1),
  MONGODB_DB_NAME: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().min(1),
  JWT_AUDIENCE: z.string().min(1),
  ACCESS_TOKEN_TTL: z.literal('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().refine((value) => value === 30),
  COOKIE_DOMAIN: z.string().min(1).optional(),
  COOKIE_SECURE: z.enum(['true', 'false']),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']),
  CORS_ORIGINS: z.string().min(1),
  TRUST_PROXY: z.coerce.number().int().nonnegative().optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  SENTRY_DSN: z.string().url().optional(),
  EMAIL_API_KEY: z.string().min(1).optional(),
  MAIL_FROM: z.string().email().optional(),
  DEV_SEED_EMAIL: z.string().email().optional(),
  DEV_SEED_PASSWORD: z.string().min(12).optional(),
}).superRefine((configuration, context) => {
  const origins = configuration.CORS_ORIGINS.split(',').map((origin) => origin.trim())
  if (origins.length === 0 || origins.some((origin) => origin === '*' || origin.length === 0)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['CORS_ORIGINS'], message: 'List exact origins; wildcards are not allowed.' })
  }
  for (const origin of origins) {
    try {
      if (new URL(origin).origin !== origin) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ['CORS_ORIGINS'], message: `Origin must not include a path: ${origin}` })
      }
    } catch {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['CORS_ORIGINS'], message: 'Every CORS origin must be a valid origin URL.' })
    }
  }
  if (configuration.NODE_ENV === 'production') {
    if (configuration.COOKIE_SECURE !== 'true') {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['COOKIE_SECURE'], message: 'Secure cookies are required in production.' })
    }
    if (!configuration.COOKIE_DOMAIN) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['COOKIE_DOMAIN'], message: 'COOKIE_DOMAIN is required in production.' })
    }
    if (configuration.TRUST_PROXY === undefined) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['TRUST_PROXY'], message: 'TRUST_PROXY is required in production.' })
    }
  }
})

const result = schema.safeParse(process.env)
if (!result.success) {
  const details = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')
  throw new Error(`Invalid environment: ${details}`)
}

if (result.data.COOKIE_SAMESITE === 'none' && result.data.COOKIE_SECURE !== 'true') {
  throw new Error('COOKIE_SECURE must be true when COOKIE_SAMESITE=none')
}

export const env = {
  ...result.data,
  corsOrigins: result.data.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
  cookieSecure: result.data.COOKIE_SECURE === 'true',
  isProduction: result.data.NODE_ENV === 'production',
}
