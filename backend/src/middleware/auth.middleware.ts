
import type {
  Request,
  Response,
  NextFunction
} from "express";

import User from "../models/User.js";
import { verifyAccessToken } from "../utils/tokens.js";
import { ApiError } from "../utils/ApiError.js";

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const authorization = req.headers.authorization;

    if (
      !authorization ||
      !authorization.startsWith("Bearer ")
    ) {
      throw new ApiError(
        401,
        "Authentication required"
      );
    }

    const token = authorization.slice(7);

    let payload;

    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new ApiError(
        401,
        "Invalid or expired access token"
      );
    }

    const user = await User.findById(
      payload.userId
    ).select("role isActive");

    if (!user || !user.isActive) {
      throw new ApiError(
        401,
        "User account is unavailable"
      );
    }

    req.user = {
      userId: user._id.toString(),
      role: user.role as "user" | "admin"
    };

    next();

  } catch (error) {
    next(error);
  }
}
