
import type {
  Request,
  Response,
  NextFunction
} from "express";

import { ApiError } from "../utils/ApiError.js";

export function authorize(
  ...roles: ("user" | "admin")[]
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    if (!req.user) {
      return next(
        new ApiError(401, "Authentication required")
      );
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(403, "Access denied")
      );
    }

    next();
  };
}
