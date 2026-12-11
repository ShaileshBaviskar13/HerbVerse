
import type {
  Request,
  Response
} from "express";

import {
  plantIdSchema,
  plantListSchema,
  plantSearchSchema
} from "../validators/plant.validator.js";

import {
  getPlants,
  getPlantById,
  getPlantAnatomy,
  getPlantCategories,
  getPlantStats
} from "../services/plant.service.js";

export async function listPlants(
  req: Request,
  res: Response
) {
  const input = plantListSchema.parse(
    req.query
  );

  const result = await getPlants(input);

  res.status(200).json({
    success: true,
    data: result
  });
}

export async function searchPlants(
  req: Request,
  res: Response
) {
  const input = plantSearchSchema.parse(
    req.query
  );

  const result = await getPlants(input);

  res.status(200).json({
    success: true,
    data: result
  });
}

export async function plantDetails(
  req: Request,
  res: Response
) {
  const plantId = plantIdSchema.parse(
    req.params.plantId
  );

  const plant = await getPlantById(plantId);

  res.status(200).json({
    success: true,
    data: { plant }
  });
}

export async function plantAnatomy(
  req: Request,
  res: Response
) {
  const plantId = plantIdSchema.parse(
    req.params.plantId
  );

  const plant =
    await getPlantAnatomy(plantId);

  res.status(200).json({
    success: true,
    data: { plant }
  });
}

export async function plantCategories(
  _req: Request,
  res: Response
) {
  const categories =
    await getPlantCategories();

  res.status(200).json({
    success: true,
    data: { categories }
  });
}

export async function plantStats(
  _req: Request,
  res: Response
) {
  const stats = await getPlantStats();

  res.status(200).json({
    success: true,
    data: stats
  });
}
