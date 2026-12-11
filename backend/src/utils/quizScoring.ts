
import { quizConfig } from "../config/quiz.js";

export function calculateStars(
  score: number
): number {
  if (
    !Number.isInteger(score) ||
    score < 0 ||
    score > quizConfig.questionsPerQuiz
  ) {
    throw new Error("Invalid quiz score");
  }

  if (
    score >=
    quizConfig.starThresholds.threeStars
  ) {
    return 3;
  }

  if (
    score >=
    quizConfig.starThresholds.twoStars
  ) {
    return 2;
  }

  if (
    score >=
    quizConfig.starThresholds.oneStar
  ) {
    return 1;
  }

  return 0;
}

export function calculateQuizResult(
  score: number
) {
  const stars = calculateStars(score);

  const totalQuestions =
    quizConfig.questionsPerQuiz;

  const percentage = Number(
    (
      score /
      totalQuestions *
      100
    ).toFixed(2)
  );

  return {
    score,
    totalQuestions,

    correctAnswers: score,

    incorrectAnswers:
      totalQuestions - score,

    percentage,
    stars,

    passed:
      score >= quizConfig.passingScore
  };
}
