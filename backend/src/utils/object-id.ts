import { Types } from 'mongoose'
import { z } from 'zod'

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Expected a 24-character ObjectId.')

export function toObjectId(value: string): Types.ObjectId {
  return new Types.ObjectId(objectIdSchema.parse(value))
}
