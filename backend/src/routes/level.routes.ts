
import { Router } from "express";

import {
  listLevels,
  levelDetails
} from "../controllers/level.controller.js";

import {
  authenticate
} from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.get("/", listLevels);

router.get("/:levelNumber", levelDetails);

export default router;
