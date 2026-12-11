
import type {
  Request,
  Response
} from "express";

import {
  getLevels,
  getLevelByNumber
} from "../services/level.service.js";

import {
  levelNumberSchema
} from "../validators/plant.validator.js";

import { ApiError } from "../utils/ApiError.js";

export async function listLevels(
  req: Request,
  res: Response
) {
  if (!req.user) {
    throw new ApiError(
      401,
      "Authentication required"
    );
  }

  const result = await getLevels(
    req.user.userId
  );

  res.status(200).json({
    success: true,
    data: result
  });
}

export async function levelDetails(
  req: Request,
  res: Response
) {
  if (!req.user) {
    throw new ApiError(
      401,
      "Authentication required"
    );
  }

  const levelNumber =
    levelNumberSchema.parse(
      req.params.levelNumber
    );

  const level = await getLevelByNumber(
    req.user.userId,
    levelNumber
  );

  res.status(200).json({
    success: true,
    data: { level }
  });
}
