
import { Schema, model } from "mongoose";

const questionSchema = new Schema(
  {
    plantId: {
      type: Number,
      required: true,
      min: 1,
      max: 200
    },

    questionNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 15
    },

    question: {
      type: String,
      required: true
    },

    options: {
      type: [String],
      required: true,
      validate: {
        validator: (v: string[]) => v.length === 4,
        message: "Exactly four options are required"
      }
    },

    correctOption: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
      select: false
    },

    explanation: {
      type: String,
      default: "",
      select: false
    },

    reviewStatus: {
      type: String,
      enum: ["pending", "verified"],
      default: "pending"
    }
  },
  {
    timestamps: true,
    collection: "questions"
  }
);

questionSchema.index(
  { plantId: 1, questionNumber: 1 },
  { unique: true }
);

export default model("Question", questionSchema);
