
import { Schema, model } from "mongoose";

const answerSchema = new Schema(
  {
    questionId: {
      type: Schema.Types.ObjectId,
      ref: "Question",
      required: true
    },

    selectedOption: {
      type: Number,
      min: 0,
      max: 3,
      required: true
    },

    isCorrect: Boolean
  },
  { _id: false }
);

const quizAttemptSchema = new Schema(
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

    answers: [answerSchema],

    score: {
      type: Number,
      min: 0,
      max: 15,
      default: 0
    },

    stars: {
      type: Number,
      min: 0,
      max: 3,
      default: 0
    },

    status: {
      type: String,
      enum: ["in-progress", "submitted", "expired"],
      default: "in-progress"
    },

    startedAt: {
      type: Date,
      default: Date.now
    },

    submittedAt: Date
  },
  {
    timestamps: true,
    collection: "quizAttempts"
  }
);

quizAttemptSchema.index({
  userId: 1,
  submittedAt: -1
});

export default model("QuizAttempt", quizAttemptSchema);
