
import type {
  QueryFilter,
  InferSchemaType
} from "mongoose";

import Plant from "../models/Plant.js";
import Question from "../models/Question.js";

import {
  contentConfig,
  getPlantVisibilityFilter
} from "../config/content.js";

import { ApiError } from "../utils/ApiError.js";

import type {
  PlantListInput
} from "../validators/plant.validator.js";

type PlantDocument =
  InferSchemaType<typeof Plant.schema>;

type QuestionDocument =
  InferSchemaType<typeof Question.schema>;

type PlantFilter =
  QueryFilter<PlantDocument>;

type QuestionFilter =
  QueryFilter<QuestionDocument>;

const plantListFields = [
  "plantId",
  "levelNumber",
  "slug",
  "name",
  "scientificName",
  "family",
  "category",
  "description",
  "color",
  "accentColor",
  "icon",
  "unsplashQuery",
  "images",
  "reviewStatus"
].join(" ");

const plantDetailFields = [
  plantListFields,
  "habitat",
  "uses",
  "anatomy",
  "gardenX",
  "gardenY",
  "sources"
].join(" ");

function escapeRegex(value: string): string {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
}

export async function getPlants(
  input: PlantListInput
) {
  const {
    page,
    limit,
    search,
    category,
    sort,
    order
  } = input;

  const searchPattern = search
    ? new RegExp(escapeRegex(search), "i")
    : undefined;

  const filter: PlantFilter =
    getPlantVisibilityFilter();

  if (category) {
    filter.category = new RegExp(
      `^${escapeRegex(category)}$`,
      "i"
    );
  }

  if (searchPattern) {
    filter.$or = [
      { name: searchPattern },
      { scientificName: searchPattern },
      { family: searchPattern },
      { category: searchPattern }
    ];
  }

  const sortField =
    sort === "id" ? "plantId" : sort;

  const sortDirection =
    order === "asc" ? 1 : -1;

  const skip = (page - 1) * limit;

  const [plants, total] = await Promise.all([
    Plant.find(filter)
      .select(plantListFields)
      .sort({
        [sortField]: sortDirection,
        _id: 1
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    Plant.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    plants,

    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    }
  };
}

export async function getPlantById(
  plantId: number
) {
  const filter: PlantFilter =
    getPlantVisibilityFilter();

  filter.plantId = plantId;

  const plant = await Plant.findOne(filter)
    .select(plantDetailFields)
    .lean();

  if (!plant) {
    throw new ApiError(
      404,
      "Plant not found"
    );
  }

  return plant;
}

export async function getPlantAnatomy(
  plantId: number
) {
  const filter: PlantFilter =
    getPlantVisibilityFilter();

  filter.plantId = plantId;

  const plant = await Plant.findOne(filter)
    .select(
      "plantId name scientificName anatomy reviewStatus"
    )
    .lean();

  if (!plant) {
    throw new ApiError(
      404,
      "Plant not found"
    );
  }

  return plant;
}

export async function getPlantCategories() {
  const categories = await Plant.aggregate([
    {
      $match: getPlantVisibilityFilter()
    },
    {
      $group: {
        _id: "$category",
        plantCount: { $sum: 1 }
      }
    },
    {
      $project: {
        _id: 0,
        category: "$_id",
        plantCount: 1
      }
    },
    {
      $sort: {
        category: 1
      }
    }
  ]);

  return categories;
}

export async function getPlantStats() {
  const visibilityFilter: PlantFilter =
    getPlantVisibilityFilter();

  const [
    availablePlantIds,
    totalImportedPlants,
    totalImportedQuestions,
    publishedPlants
  ] = await Promise.all([
    Plant.distinct(
      "plantId",
      visibilityFilter
    ),

    Plant.countDocuments(),

    Question.countDocuments(),

    Plant.countDocuments({
      isPublished: true,
      reviewStatus: "verified"
    })
  ]);

  const questionFilter: QuestionFilter = {
    plantId: {
      $in: availablePlantIds
    }
  };

  if (!contentConfig.allowUnpublished) {
    questionFilter.reviewStatus = "verified";
  }

  const availableQuestions =
    await Question.countDocuments(
      questionFilter
    );

  return {
    availablePlants: availablePlantIds.length,

    targetPlants: contentConfig.targetPlants,

    availableQuestions,

    targetQuestions:
      contentConfig.targetQuestions,

    questionsPerPlant:
      contentConfig.questionsPerPlant,

    totalImportedPlants,

    totalImportedQuestions,

    publishedPlants,

    remainingPlants: Math.max(
      0,
      contentConfig.targetPlants -
      totalImportedPlants
    ),

    remainingQuestions: Math.max(
      0,
      contentConfig.targetQuestions -
      totalImportedQuestions
    ),

    previewMode:
      contentConfig.allowUnpublished
  };
}
