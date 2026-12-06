import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { AppError } from '../src/utils/app-error.js'

const optionSchema = z.object({
  text: z.string().min(1).max(300),
  isCorrect: z.boolean(),
}).strict()

const plantSchema = z.object({
  id: z.number().int().min(1).max(50),
  slug: z.string().min(1).max(60),
  name: z.string().min(1).max(80),
  scientificName: z.string().min(1).max(120),
  family: z.string().min(1).max(120),
  category: z.string().min(1).max(120),
  habitat: z.string(),
  description: z.string(),
  uses: z.array(z.string()).length(5),
  icon: z.string().min(1).max(8),
  accentColor: z.string().regex(/^#[\da-f]{6}$/i),
  cardGradient: z.string().min(1),
  gardenX: z.number().int().min(0).max(100).nullable(),
  gardenY: z.number().int().min(0).max(100).nullable(),
  isPublished: z.boolean(),
  anatomy: z.array(z.object({
    position: z.number().int().positive(),
    part: z.string().min(1).max(40),
    emoji: z.string().min(1).max(8),
    description: z.string(),
    color: z.string().regex(/^#[\da-f]{6}$/i),
  }).strict()).min(4).max(5),
  questions: z.array(z.object({
    position: z.number().int().min(1).max(15),
    prompt: z.string().min(1),
    options: z.array(optionSchema).length(4),
  }).strict()).length(15),
}).strict()

export type SeedPlant = z.infer<typeof plantSchema>

export function validateSeedData(value: unknown): SeedPlant[] {
  const parsed = z.object({ plants: z.array(plantSchema) }).strict().safeParse(value)
  if (!parsed.success) {
    throw new AppError(1, 'INVALID_SEED_DATA', parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('\n'))
  }

  const plants = parsed.data.plants
  const issues: string[] = []
  const ids = new Set<number>()
  const slugs = new Set<string>()
  if (plants.length !== 50) issues.push(`Expected 50 plants, got ${plants.length}.`)

  for (const plant of plants) {
    if (ids.has(plant.id)) issues.push(`Duplicate plant id ${plant.id}.`)
    ids.add(plant.id)
    if (slugs.has(plant.slug)) issues.push(`Duplicate plant slug ${plant.slug}.`)
    slugs.add(plant.slug)
    if (plant.id <= 15 && (plant.gardenX === null || plant.gardenY === null)) {
      issues.push(`Plant ${plant.id} requires garden coordinates.`)
    }
    if (plant.id > 15 && (plant.gardenX !== null || plant.gardenY !== null)) {
      issues.push(`Plant ${plant.id} must not have garden coordinates.`)
    }
    if (plant.id > 10 && plant.isPublished) issues.push(`Unreviewed plant ${plant.id} must not be published.`)
    const prompts = new Set<string>()
    for (const [index, question] of plant.questions.entries()) {
      if (question.position !== index + 1) issues.push(`Plant ${plant.id} question positions must be 1 to 15.`)
      const prompt = question.prompt.trim().toLowerCase()
      if (prompts.has(prompt)) issues.push(`Plant ${plant.id} has a duplicate question prompt.`)
      prompts.add(prompt)
      if (question.options.filter((option) => option.isCorrect).length !== 1) {
        issues.push(`Plant ${plant.id} question ${question.position} must have exactly one correct option.`)
      }
    }
  }
  for (let id = 1; id <= 50; id += 1) {
    if (!ids.has(id)) issues.push(`Missing plant id ${id}.`)
  }
  if (issues.length > 0) throw new AppError(1, 'INVALID_SEED_DATA', issues.join('\n'))
  return plants
}

const dataFile = fileURLToPath(new URL('./data/plants.json', import.meta.url))
const parsedData: unknown = JSON.parse(readFileSync(dataFile, 'utf8'))
export const plants = validateSeedData(parsedData)
