import { apiRequest } from "./client"

import type {
  Achievement,
  AuthResult,
  GameState,
  GardenPlant,
  Plant,
  PlantSummary,
  ProgressImportLevel,
  QuizAttempt,
  QuizResult,
  SubmitAnswer,
  User,
} from "../types/api"

export const register = (input: {
  email: string
  password: string
  displayName: string
}): Promise<AuthResult> =>
  apiRequest("/auth/register", { method: "POST", body: JSON.stringify(input) })

export const login = (input: {
  email: string
  password: string
}): Promise<AuthResult> =>
  apiRequest("/auth/login", { method: "POST", body: JSON.stringify(input) })

export const refresh = (): Promise<{ accessToken: string }> =>
  apiRequest(
    "/auth/refresh",
    { method: "POST", headers: { "X-Requested-With": "herbverse" } },
    false,
  )

export const logout = (): Promise<void> =>
  apiRequest(
    "/auth/logout",
    { method: "POST", headers: { "X-Requested-With": "herbverse" } },
    false,
  )

export const getMe = (): Promise<{ user: User }> => apiRequest("/me")

export const getPlants = (): Promise<PlantSummary[]> => apiRequest("/plants")

export const getPlant = (id: number): Promise<Plant> =>
  apiRequest(`/plants/${id}`)

export const getGardenPlants = (): Promise<GardenPlant[]> =>
  apiRequest("/garden/plants")

export const getGameState = (): Promise<GameState> =>
  apiRequest("/me/game-state")

export const getAchievements = (): Promise<Achievement[]> =>
  apiRequest("/me/achievements")

export const getGardenDiscoveries = (): Promise<number[]> =>
  apiRequest("/garden/discoveries")

export const discoverGardenPlant = (plantId: number): Promise<{
  plantId: number

  alreadyDiscovered: boolean

  gardenDiscoveries: number
}> =>
  apiRequest("/garden/discoveries", {
    method: "POST",
    body: JSON.stringify({ plantId }),
  })

export const startAttempt = (plantId: number): Promise<QuizAttempt> =>
  apiRequest(`/levels/${plantId}/attempts`, { method: "POST" })

export const getAttempt = (
  attemptId: string,
): Promise<QuizAttempt | QuizResult> => apiRequest(`/attempts/${attemptId}`)

export const submitAttempt = (
  attemptId: string,
  answers: SubmitAnswer[],
): Promise<QuizResult> =>
  apiRequest(`/attempts/${attemptId}/submit`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  })

export const importProgress = (
  levels: ProgressImportLevel[],
): Promise<GameState> =>
  apiRequest("/me/progress/import", {
    method: "POST",
    body: JSON.stringify({ levels }),
  })
