
import { Schema, model } from "mongoose";

const progressSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    plantId: {
      type: Number,
      required: true,
      min: 1,
      max: 200
    },

    bestScore: {
      type: Number,
      min: 0,
      max: 15,
      default: 0
    },

    bestStars: {
      type: Number,
      min: 0,
      max: 3,
      default: 0
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0
    },

    completed: {
      type: Boolean,
      default: false
    },

    completedAt: Date,
    lastAttemptAt: Date
  },
  {
    timestamps: true,
    collection: "userProgress"
  }
);

progressSchema.index(
  { userId: 1, plantId: 1 },
  { unique: true }
);

export default model("UserProgress", progressSchema);
