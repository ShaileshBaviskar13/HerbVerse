
import { Schema, model } from "mongoose";

const anatomySchema = new Schema(
  {
    part: { type: String, required: true },
    emoji: { type: String, required: true },
    description: { type: String, required: true },
    color: { type: String, required: true }
  },
  { _id: false }
);

const plantSchema = new Schema(
  {
    plantId: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      max: 200
    },

    levelNumber: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      max: 200
    },

    slug: {
      type: String,
      required: true,
      unique: true
    },

    name: { type: String, required: true },
    scientificName: { type: String, required: true },
    family: { type: String, required: true },
    category: { type: String, required: true },
    habitat: { type: String, required: true },
    description: { type: String, required: true },

    uses: [{ type: String }],
    anatomy: [anatomySchema],

    color: { type: String, required: true },
    accentColor: { type: String, required: true },

    gardenX: { type: Number, min: 0, max: 100 },
    gardenY: { type: Number, min: 0, max: 100 },

    icon: String,
    unsplashQuery: String,

    images: [{ type: String }],
    sources: [{ type: String }],

    reviewStatus: {
      type: String,
      enum: ["pending", "verified"],
      default: "pending"
    },

    isPublished: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    collection: "plants"
  }
);

plantSchema.index({ category: 1 });
plantSchema.index({ name: "text", scientificName: "text" });

export default model("Plant", plantSchema);
