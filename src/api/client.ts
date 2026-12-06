import type { ApiEnvelope } from "../types/api"

const API_BASE = (import.meta.env.VITE_API_URL || "/api/v1").replace(/\/+$/, "")

let accessToken: string | null = null

let sessionExpiredHandler: () => void = () => undefined

let refreshPromise: Promise<string | null> | null = null

const ERROR_MESSAGES: Record<string, string> = {
  ALREADY_IMPORTED: "Legacy progress has already been imported.",

  ATTEMPT_ALREADY_SUBMITTED: "This quiz has already been submitted.",

  ATTEMPT_EXPIRED:
    "This quiz attempt expired. Start a new attempt to continue.",

  EMAIL_TAKEN: "An account already exists with this email address.",

  FORBIDDEN: "You do not have permission to perform this action.",

  INCONSISTENT_PROGRESS: "The saved legacy progress could not be imported.",

  INTERNAL_ERROR:
    "The service could not complete your request. Please try again.",

  INVALID_CREDENTIALS: "The email or password is incorrect.",

  INVALID_REFRESH: "Your session has expired. Please sign in again.",

  LEVEL_LOCKED: "Complete the previous level before starting this one.",

  NOT_FOUND: "The requested content could not be found.",

  PAYLOAD_TOO_LARGE: "The submitted information is too large.",

  PLANT_NOT_PLAYABLE: "This plant’s quiz is not available yet.",

  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",

  SERVICE_UNAVAILABLE:
    "The service is temporarily unavailable. Please try again.",

  UNAUTHENTICATED: "Please sign in to continue.",

  UNSUPPORTED_MEDIA_TYPE:
    "The server could not process this request. Please try again.",

  VALIDATION_ERROR:
    "Some information is invalid. Check your entries and try again.",
}

export class ApiError extends Error {
  readonly code: string

  readonly status: number

  readonly requestId: string | null

  constructor(
    code: string,
    message: string,
    status: number,
    requestId: string | null,
  ) {
    super(message)

    this.name = "ApiError"

    this.code = code

    this.status = status

    this.requestId = requestId
  }
}

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function setSessionExpiredHandler(handler: () => void): void {
  sessionExpiredHandler = handler
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return (
      ERROR_MESSAGES[error.code] ??
      "The request could not be completed. Please try again."
    )
  }

  if (error instanceof Error && error.message) return error.message

  return "Something went wrong. Please try again."
}

function readError(response: Response, payload: unknown): ApiError {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = payload.error

    if (error && typeof error === "object" && "code" in error) {
      const code =
        typeof error.code === "string" ? error.code : "INTERNAL_ERROR"

      const message =
        "message" in error && typeof error.message === "string"
          ? error.message
          : "The request could not be completed."

      return new ApiError(
        code,
        message,
        response.status,
        response.headers.get("X-Request-Id"),
      )
    }
  }

  return new ApiError(
    "INTERNAL_ERROR",
    "The request could not be completed.",
    response.status,
    response.headers.get("X-Request-Id"),
  )
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",

        credentials: "include",

        headers: { "X-Requested-With": "herbverse" },
      })

      if (!response.ok) return null

      const payload: unknown = await response.json()

      if (
        payload &&
        typeof payload === "object" &&
        "data" in payload &&
        payload.data &&
        typeof payload.data === "object" &&
        "accessToken" in payload.data &&
        typeof payload.data.accessToken === "string"
      ) {
        accessToken = payload.data.accessToken

        return accessToken
      }

      return null
    })()

      .catch(() => null)

      .finally(() => {
        refreshPromise = null
      })
  }

  const token = await refreshPromise

  if (!token) {
    accessToken = null

    sessionExpiredHandler()
  }

  return token
}

export async function apiRequest<T>(
  path: string,

  init: RequestInit = {},

  retryAfterRefresh = true,
): Promise<T> {
  const headers = new Headers(init.headers)

  if (init.body && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json")

  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`)

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,

    headers,

    credentials: "include",
  })

  if (response.status === 401 && retryAfterRefresh && accessToken) {
    const refreshedToken = await refreshAccessToken()

    if (refreshedToken) return apiRequest<T>(path, init, false)
  }

  if (response.status === 204) return undefined as T

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) throw readError(response, payload)

  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as ApiEnvelope<T>).data
  }

  throw new ApiError(
    "INTERNAL_ERROR",
    "The server returned an invalid response.",
    response.status,
    response.headers.get("X-Request-Id"),
  )
}
