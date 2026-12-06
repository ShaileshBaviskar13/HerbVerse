export interface User {
  id: string

  email: string

  displayName: string

  role: "user" | "admin"

  theme: "dark" | "light"
}

export interface AuthResult {
  user: User
  accessToken: string
}

export interface AuthInput {
  email: string
  password: string
  displayName: string
}

export interface LevelState {
  id: number

  unlocked: boolean

  completed: boolean

  stars: number

  bestScore: number
}

export interface GameState {
  levels: LevelState[]

  totalStars: number

  plantsDiscovered: number

  gardenDiscoveries: number

  rank: string

  completionPct: number
}

export interface AnatomyPart {
  part: string

  emoji: string

  description: string

  color: string
}

export interface PlantSummary {
  id: number

  name: string

  scientificName: string

  category: string

  icon: string

  accentColor: string

  cardGradient: string
}

export interface Plant extends PlantSummary {
  family: string

  habitat: string

  description: string

  uses: string[]

  anatomy: AnatomyPart[]
}

export interface GardenPlant {
  id: number

  name: string

  scientificName: string

  description: string

  x: number

  y: number

  icon: string

  accentColor: string
}

export interface QuizOption {
  id: string

  text: string
}

export interface QuizQuestion {
  id: string

  prompt: string

  options: QuizOption[]
}

export interface QuizAttempt {
  attemptId: string

  plantId: number

  expiresAt: string

  questions: QuizQuestion[]
}

export interface SubmitAnswer {
  questionId: string
  optionId: string | null
}

export interface QuizReview {
  questionId: string

  prompt: string

  selectedOptionId: string | null

  selectedText: string | null

  correctOptionId: string

  correctText: string

  isCorrect: boolean

  points: number
}

export interface QuizResult {
  result: {
    score: number

    maxScore: number

    correctCount: number

    incorrectCount: number

    percentage: number

    passed: boolean

    stars: number

    nextLevelUnlocked: boolean
  }

  review: QuizReview[]

  progress: {
    level: LevelState

    totalStars: number

    plantsDiscovered: number

    rank: string

    completionPct: number
  }

  newAchievements: Achievement[]
}

export interface Achievement {
  id: string

  title: string

  description: string

  unlocked: boolean
}

export interface ProgressImportLevel {
  id: number

  completed: boolean

  stars: number

  bestScore: number
}

export interface ApiEnvelope<T> {
  data: T
}
