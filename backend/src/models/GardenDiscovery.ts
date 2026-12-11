
import { Schema, model } from "mongoose";

const gardenDiscoverySchema = new Schema(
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

    discoveredAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: "gardenDiscoveries"
  }
);

gardenDiscoverySchema.index(
  { userId: 1, plantId: 1 },
  { unique: true }
);

export default model("GardenDiscovery", gardenDiscoverySchema);
