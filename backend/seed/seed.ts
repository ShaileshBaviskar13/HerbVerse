import '../src/loadEnv.js'
import mongoose from 'mongoose'
import { closeDatabase, connectDatabase } from '../src/db/connection.js'
import { PlantModel } from '../src/modules/plants/plant.model.js'
import { QuizQuestionModel } from '../src/modules/plants/quiz-question.model.js'
import { plants, type SeedPlant } from './validate.js'

function optionsSignature(options: { text: string; isCorrect: boolean }[]): string {
  return options.map(({ text, isCorrect }) => JSON.stringify([text, isCorrect])).sort().join('\n')
}

function sameQuestion(
  existing: { prompt: string; options: { text: string; isCorrect?: boolean }[] },
  desired: SeedPlant['questions'][number],
): boolean {
  return existing.prompt === desired.prompt && optionsSignature(existing.options as { text: string; isCorrect: boolean }[]) === optionsSignature(desired.options)
}

async function seedPlant(plant: SeedPlant): Promise<void> {
  const session = await mongoose.startSession()
  try {
    await session.withTransaction(async () => {
      const { id, anatomy, questions, gardenX, gardenY, ...plantFields } = plant
      await PlantModel.findOneAndUpdate(
        { _id: id },
        {
          $set: {
            _id: id,
            ...plantFields,
            ...(gardenX === null || gardenY === null ? {} : { gardenX, gardenY }),
            anatomy: anatomy.map(({ part, emoji, description, color }) => ({ part, emoji, description, color })),
          },
          ...(gardenX === null || gardenY === null ? { $unset: { gardenX: '', gardenY: '' } } : {}),
        },
        { upsert: true, new: true, runValidators: true, session, setDefaultsOnInsert: true },
      )

      const existing = await QuizQuestionModel.find({ plantId: id }).select('+options.isCorrect').session(session)
      for (const question of existing) {
        if (question.isActive && !questions.some((seedQuestion) => seedQuestion.position === question.position)) {
          question.isActive = false
          await question.save({ session })
        }
      }

      for (const question of questions) {
        const activeQuestion = existing.find((item) => item.isActive && item.position === question.position)
        if (activeQuestion && sameQuestion(activeQuestion, question)) continue
        if (activeQuestion) {
          activeQuestion.isActive = false
          await activeQuestion.save({ session })
        }

        const priorRevision = existing.find(
          (item) => !item.isActive && item.position === question.position && sameQuestion(item, question),
        )
        if (priorRevision) {
          priorRevision.isActive = true
          await priorRevision.save({ session })
          continue
        }

        await QuizQuestionModel.create([{
          plantId: id,
          position: question.position,
          prompt: question.prompt,
          options: question.options,
          isActive: true,
        }], { session })
      }
    }, { writeConcern: { w: 'majority' } })
  } finally {
    await session.endSession()
  }
}

async function main(): Promise<void> {
  for (const plant of plants) await seedPlant(plant)
  console.info(`Seeded ${plants.length} reviewed plant records.`)
}

try {
  await connectDatabase({ autoIndex: false })
  await main()
} catch (error) {
  console.error('Content seed failed:', error instanceof Error ? error.message : 'Unknown error')
  process.exitCode = 1
} finally {
  await closeDatabase()
}
