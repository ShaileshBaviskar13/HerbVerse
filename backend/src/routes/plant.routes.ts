
import { Router } from "express";

import {
  listPlants,
  searchPlants,
  plantDetails,
  plantAnatomy,
  plantCategories,
  plantStats
} from "../controllers/plant.controller.js";

const router = Router();

router.get("/", listPlants);

router.get("/categories", plantCategories);

router.get("/search", searchPlants);

router.get("/stats", plantStats);

router.get("/:plantId/anatomy", plantAnatomy);

router.get("/:plantId", plantDetails);

export default router;
