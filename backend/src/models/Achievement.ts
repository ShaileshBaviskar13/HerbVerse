
import { Schema, model } from "mongoose";

const achievementSchema = new Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true
    },

    name: {
      type: String,
      required: true
    },

    description: {
      type: String,
      required: true
    },

    icon: String,

    criteria: {
      type: {
        type: String,
        enum: [
          "completedLevels",
          "totalStars",
          "gardenDiscoveries",
          "perfectScores"
        ],
        required: true
      },

      target: {
        type: Number,
        required: true,
        min: 1
      }
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: "achievements"
  }
);

export default model("Achievement", achievementSchema);
