
import { z } from "zod";

import {
  contentConfig
} from "../config/content.js";

import {
  quizConfig
} from "../config/quiz.js";

export const objectIdSchema = z.string()
  .regex(
    /^[a-fA-F0-9]{24}$/,
    "Invalid MongoDB ObjectId"
  );

export const startQuizSchema = z.object({
  levelNumber: z.number()
    .int()
    .min(1)
    .max(contentConfig.targetPlants)
}).strict();

export const quizAnswerSchema = z.object({
  questionId: objectIdSchema.transform(
    value => value.toLowerCase()
  ),

  selectedOption: z.number()
    .int()
    .min(0)
    .max(3)
}).strict();

export const submitQuizSchema = z.object({
  answers: z.array(quizAnswerSchema)
    .length(quizConfig.questionsPerQuiz)
}).strict().superRefine((data, ctx) => {
  const questionIds = data.answers.map(
    answer => answer.questionId
  );

  const uniqueIds = new Set(questionIds);

  if (
    uniqueIds.size !== questionIds.length
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["answers"],
      message:
        "Duplicate question IDs are not allowed"
    });
  }
});

export const quizHistorySchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .max(10000)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(10),

  plantId: z.coerce.number()
    .int()
    .min(1)
    .max(contentConfig.targetPlants)
    .optional(),

  status: z.enum([
    "in-progress",
    "submitted",
    "expired"
  ]).optional()
}).strict();

export type StartQuizInput =
  z.infer<typeof startQuizSchema>;

export type SubmitQuizInput =
  z.infer<typeof submitQuizSchema>;

export type QuizHistoryInput =
  z.infer<typeof quizHistorySchema>;
