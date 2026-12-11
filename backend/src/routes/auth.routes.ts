
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  register,
  login,
  refresh,
  logout,
  getMe
} from "../controllers/auth.controller.js";

import {
  authenticate
} from "../middleware/auth.middleware.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many attempts. Try again later."
  }
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

router.post("/register", authLimiter, register);

router.post("/login", authLimiter, login);

router.post("/refresh", refreshLimiter, refresh);

router.post("/logout", logout);

router.get("/me", authenticate, getMe);

export default router;
