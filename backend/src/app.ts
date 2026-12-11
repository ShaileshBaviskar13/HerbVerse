
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import plantRoutes from "./routes/plant.routes.js";
import levelRoutes from "./routes/level.routes.js";

import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";

import {
  errorHandler
} from "./middleware/errorHandler.js";

const app = express();

const frontendUrl =
  process.env.FRONTEND_URL ||
  "http://localhost:5173";

app.use(helmet());

app.use(cors({
  origin: frontendUrl,
  credentials: true
}));

app.use(express.json({ limit: "100kb" }));

app.use(cookieParser());

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

// Prevent cross-origin browser requests
// from changing authentication state.
app.use("/api/auth", (req, res, next) => {
  const origin = req.get("origin");

  if (
    req.method === "POST" &&
    origin &&
    origin !== frontendUrl
  ) {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed"
    });
  }

  next();
});

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/plants", plantRoutes);
app.use("/api/levels", levelRoutes);

// Unknown routes
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// Error handler must remain last
app.use(errorHandler);

export default app;
