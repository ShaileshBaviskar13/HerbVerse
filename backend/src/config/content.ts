
import type {
  QueryFilter,
  InferSchemaType
} from "mongoose";

import type Plant from "../models/Plant.js";

type PlantDocument =
  InferSchemaType<typeof Plant.schema>;

export const contentConfig = {
  targetPlants: 200,

  questionsPerPlant: 15,

  get targetQuestions(): number {
    return this.targetPlants * this.questionsPerPlant;
  },

  get allowUnpublished(): boolean {
    return (
      process.env.NODE_ENV === "development" &&
      process.env.ALLOW_UNPUBLISHED_CONTENT === "true"
    );
  }
};

export function getPlantVisibilityFilter():
  QueryFilter<PlantDocument> {

  if (contentConfig.allowUnpublished) {
    return {};
  }

  return {
    isPublished: true,
    reviewStatus: "verified"
  };
}
