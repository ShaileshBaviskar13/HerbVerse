import mongoose, { InferSchemaType, model, Schema, Types, type Model } from 'mongoose'
import { configureSafeJson } from '../../db/schema-options.js'

const refreshTokenSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    familyId: { type: Schema.Types.ObjectId, required: true },
    tokenHash: { type: String, required: true, match: /^[a-f\d]{64}$/ },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    replacedById: { type: Schema.Types.ObjectId, default: null },
    userAgent: { type: String, maxlength: 256 },
    ip: { type: String, maxlength: 45 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, strict: true, collection: 'refreshTokens' },
)

configureSafeJson(refreshTokenSchema)
refreshTokenSchema.index({ tokenHash: 1 }, { unique: true, name: 'token_hash_unique' })
refreshTokenSchema.index({ familyId: 1 }, { name: 'family_id' })
refreshTokenSchema.index({ userId: 1 }, { name: 'user_id' })
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 2_592_000, name: 'expires_at_ttl' })

export type RefreshTokenDocument = InferSchemaType<typeof refreshTokenSchema>
export const RefreshTokenModel =
  (mongoose.models.RefreshToken as Model<RefreshTokenDocument> | undefined) ??
  model<RefreshTokenDocument>('RefreshToken', refreshTokenSchema)
export type RefreshTokenId = Types.ObjectId
