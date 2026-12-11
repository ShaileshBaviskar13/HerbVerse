
import Plant from "../models/Plant.js";
import Question from "../models/Question.js";
import UserProgress from "../models/UserProgress.js";

import {
  contentConfig,
  getPlantVisibilityFilter
} from "../config/content.js";

import { ApiError } from "../utils/ApiError.js";

export async function getLevels(
  userId: string
) {
  const [plants, progressRecords] =
    await Promise.all([
      Plant.find(getPlantVisibilityFilter())
        .select(
          [
            "plantId",
            "levelNumber",
            "name",
            "scientificName",
            "category",
            "icon",
            "color",
            "accentColor",
            "reviewStatus"
          ].join(" ")
        )
        .sort({ levelNumber: 1 })
        .lean(),

      UserProgress.find({ userId })
        .select(
          [
            "plantId",
            "bestScore",
            "bestStars",
            "attempts",
            "completed",
            "completedAt"
          ].join(" ")
        )
        .lean()
    ]);

  const plantIds = plants.map(
    plant => plant.plantId
  );

  const questionCounts =
    await Question.aggregate([
      {
        $match: {
          plantId: { $in: plantIds },

          ...(contentConfig.allowUnpublished
            ? {}
            : { reviewStatus: "verified" })
        }
      },
      {
        $group: {
          _id: "$plantId",
          count: { $sum: 1 }
        }
      }
    ]);

  const questionCountMap =
    new Map<number, number>(
      questionCounts.map(
        item => [item._id, item.count]
      )
    );

  const progressMap = new Map(
    progressRecords.map(
      progress => [progress.plantId, progress]
    )
  );

  const levels = plants.map(
    (plant, index) => {
      const progress = progressMap.get(
        plant.plantId
      );

      const previousPlant =
        index > 0 ? plants[index - 1] : null;

      const previousProgress =
        previousPlant
          ? progressMap.get(
              previousPlant.plantId
            )
          : null;

      const completed =
        progress?.completed ?? false;

      const questionCount =
        questionCountMap.get(
          plant.plantId
        ) ?? 0;

      const isReady =
        questionCount ===
        contentConfig.questionsPerPlant;

      const unlocked =
        completed ||
        (
          isReady &&
          (
            index === 0 ||
            previousProgress?.completed === true
          )
        );

      const status = completed
        ? "completed"
        : unlocked
          ? "unlocked"
          : "locked";

      return {
        levelNumber: plant.levelNumber,
        plantId: plant.plantId,

        name: plant.name,
        scientificName: plant.scientificName,
        category: plant.category,

        icon: plant.icon,
        color: plant.color,
        accentColor: plant.accentColor,

        reviewStatus: plant.reviewStatus,

        questionCount,
        isReady,
        status,

        bestScore: progress?.bestScore ?? 0,
        stars: progress?.bestStars ?? 0,
        attempts: progress?.attempts ?? 0,

        completedAt:
          progress?.completedAt ?? null
      };
    }
  );

  const completedLevels = levels.filter(
    level => level.status === "completed"
  ).length;

  const totalStars = levels.reduce(
    (sum, level) => sum + level.stars,
    0
  );

  const unlockedLevels = levels.filter(
    level => level.status === "unlocked"
  ).length;

  const lockedLevels = levels.filter(
    level => level.status === "locked"
  ).length;

  return {
    levels,

    summary: {
      availableLevels: levels.length,

      targetLevels:
        contentConfig.targetPlants,

      completedLevels,
      unlockedLevels,
      lockedLevels,

      totalStars,

      availableStars: levels.length * 3,

      targetStars:
        contentConfig.targetPlants * 3,

      completionPercentage:
        levels.length > 0
          ? Math.round(
              completedLevels /
              levels.length * 100
            )
          : 0
    }
  };
}

export async function getLevelByNumber(
  userId: string,
  levelNumber: number
) {
  const result = await getLevels(userId);

  const level = result.levels.find(
    item => item.levelNumber === levelNumber
  );

  if (!level) {
    throw new ApiError(
      404,
      "Learning level not found"
    );
  }

  return level;
}
