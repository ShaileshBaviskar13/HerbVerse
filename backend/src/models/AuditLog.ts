
import { Schema, model } from "mongoose";

const auditLogSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },

    action: {
      type: String,
      required: true
    },

    resource: {
      type: String,
      required: true
    },

    resourceId: String,

    details: {
      type: Schema.Types.Mixed
    }
  },
  {
    timestamps: true,
    collection: "auditLogs"
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });

export default model("AuditLog", auditLogSchema);
