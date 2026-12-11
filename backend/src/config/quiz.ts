
import { contentConfig } from "./content.js";

export const quizConfig = {
  questionsPerQuiz:
    contentConfig.questionsPerPlant,

  passingScore: 8,

  starThresholds: {
    oneStar: 8,
    twoStars: 11,
    threeStars: 14
  },

  attemptExpiryMs:
    30 * 60 * 1000,

  maxStarsPerLevel: 3
};
