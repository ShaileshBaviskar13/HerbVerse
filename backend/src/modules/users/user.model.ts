import mongoose, { InferSchemaType, model, Schema, type Model } from 'mongoose'
import { configureSafeJson } from '../../db/schema-options.js'

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 40,
      set: (value: string) => value.replace(/[\u0000-\u001f\u007f]/g, '').trim(),
    },
    role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
    theme: { type: String, enum: ['dark', 'light'], default: 'dark', required: true },
    progressImportedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, strict: true, collection: 'users' },
)

userSchema.index({ email: 1 }, { unique: true, name: 'email_unique' })
configureSafeJson(userSchema)

export type UserDocument = InferSchemaType<typeof userSchema>
export const UserModel =
  (mongoose.models.User as Model<UserDocument> | undefined) ?? model<UserDocument>('User', userSchema)
