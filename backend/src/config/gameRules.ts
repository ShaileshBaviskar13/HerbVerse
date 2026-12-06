export const MAX_SCORE = 30
export const QUESTION_COUNT = 15
export const POINTS_PER_CORRECT = 2
export const PASS_SCORE = 15
export const LEVEL_COUNT = 50
export const ATTEMPT_TTL_MS = 2 * 60 * 60 * 1000
export const GARDEN_PLANT_MAX_ID = 15

export function starsForScore(score: number): number {
  if (score >= 26) return 3
  if (score >= 21) return 2
  if (score >= PASS_SCORE) return 1
  return 0
}

export const RANKS = [
  { name: 'Seedling', minStars: 0 },
  { name: 'Herbalist', minStars: 10 },
  { name: 'Botanist', minStars: 25 },
  { name: 'Naturalist', minStars: 50 },
  { name: 'Sage', minStars: 80 },
  { name: 'Grand Botanist', minStars: 120 },
] as const

export function rankFor(totalStars: number): string {
  let name: string = RANKS[0].name
  for (const rank of RANKS) {
    if (totalStars >= rank.minStars) name = rank.name
  }
  return name
}

export interface AchievementRule {
  id: string
  title: string
  description: string
  unlocked: (state: AchievementInput) => boolean
}

export interface AchievementInput {
  plantsDiscovered: number
  totalStars: number
  gardenDiscoveries: number
  levels: { stars: number }[]
}

export const ACHIEVEMENTS: AchievementRule[] = [
  { id: 'first_plant', title: 'First Discovery', description: 'Complete your first plant level', unlocked: (s) => s.plantsDiscovered >= 1 },
  { id: 'five_plants', title: 'Budding Botanist', description: 'Discover 5 medicinal plants', unlocked: (s) => s.plantsDiscovered >= 5 },
  { id: 'ten_plants', title: 'Herb Hunter', description: 'Discover 10 medicinal plants', unlocked: (s) => s.plantsDiscovered >= 10 },
  { id: 'twenty_five', title: 'Garden Half-Mastered', description: 'Complete 25 levels', unlocked: (s) => s.plantsDiscovered >= 25 },
  { id: 'perfect_quiz', title: 'Perfect Score', description: 'Earn 3 stars on any level', unlocked: (s) => s.levels.some((level) => level.stars === 3) },
  { id: 'ten_stars', title: 'Star Collector', description: 'Accumulate 10 total stars', unlocked: (s) => s.totalStars >= 10 },
  { id: 'fifty_stars', title: 'Star Master', description: 'Accumulate 50 total stars', unlocked: (s) => s.totalStars >= 50 },
  { id: 'garden_explorer', title: 'Garden Explorer', description: 'Discover 5 plants in Virtual Garden', unlocked: (s) => s.gardenDiscoveries >= 5 },
  { id: 'all_garden', title: 'Garden Sage', description: 'Discover all 15 garden plants', unlocked: (s) => s.gardenDiscoveries >= 15 },
  { id: 'all_complete', title: 'Grand Botanist', description: 'Complete all 50 levels', unlocked: (s) => s.plantsDiscovered >= 50 },
]

export function evaluateAchievements(state: AchievementInput) {
  return ACHIEVEMENTS.map((rule) => ({
    id: rule.id,
    title: rule.title,
    description: rule.description,
    unlocked: rule.unlocked(state),
  }))
}
