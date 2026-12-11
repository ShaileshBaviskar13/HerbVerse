
import { Schema, model } from "mongoose";

const userAchievementSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    achievementId: {
      type: Schema.Types.ObjectId,
      ref: "Achievement",
      required: true
    },

    unlockedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: "userAchievements"
  }
);

userAchievementSchema.index(
  { userId: 1, achievementId: 1 },
  { unique: true }
);

export default model("UserAchievement", userAchievementSchema);
