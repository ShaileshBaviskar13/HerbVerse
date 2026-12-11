
import { Schema, model } from "mongoose";

const questionSnapshotSchema = new Schema(
  {
    questionId: {
      type: Schema.Types.ObjectId,
      ref: "Question",
      required: true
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
        validator: (v: string[]) =>
          v.length === 4,

        message:
          "Exactly four options are required"
      }
    },

    correctOption: {
      type: Number,
      required: true,
      min: 0,
      max: 3
    },

    explanation: {
      type: String,
      default: ""
    }
  },
  { _id: false }
);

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

    isCorrect: {
      type: Boolean,
      required: true
    }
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

    questions: {
      type: [questionSnapshotSchema],
      required: true,
      select: false,

      validate: {
        validator: (v: unknown[]) =>
          v.length === 15,

        message:
          "Exactly 15 questions are required"
      }
    },

    answers: {
      type: [answerSchema],
      default: []
    },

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

    passed: {
      type: Boolean,
      default: false
    },

    status: {
      type: String,
      enum: [
        "in-progress",
        "submitted",
        "expired"
      ],
      default: "in-progress"
    },

    startedAt: {
      type: Date,
      default: Date.now
    },

    expiresAt: {
      type: Date,
      required: true
    },

    submittedAt: Date,

    durationSeconds: {
      type: Number,
      min: 0,
      default: 0
    }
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

quizAttemptSchema.index({
  userId: 1,
  plantId: 1,
  status: 1
});

quizAttemptSchema.index({
  status: 1,
  expiresAt: 1
});

export default model(
  "QuizAttempt",
  quizAttemptSchema
);
