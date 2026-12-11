
import type {
  Request,
  Response,
  NextFunction
} from "express";

import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",

      errors: error.issues.map(issue => ({
        field: issue.path.join("."),
        message: issue.message
      }))
    });
  }

  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    return res.status(409).json({
      success: false,
      message: "A record with these details already exists"
    });
  }

  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request"
    });
  }

  console.error(
    "Unhandled error:",
    error instanceof Error ? error.name : "UnknownError"
  );

  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
}
