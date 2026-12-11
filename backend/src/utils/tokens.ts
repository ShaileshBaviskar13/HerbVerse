
import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";

import { authConfig } from "../config/auth.js";

export interface AccessTokenPayload {
  userId: string;
  role: "user" | "admin";
}

export function generateAccessToken(
  payload: AccessTokenPayload
): string {
  return jwt.sign(
    payload,
    authConfig.accessSecret,
    {
      algorithm: "HS256",
      expiresIn: authConfig.accessTokenExpiry,
      issuer: "herbverse",
      audience: "herbverse-api"
    }
  );
}

export function verifyAccessToken(
  token: string
): AccessTokenPayload {
  const decoded = jwt.verify(
    token,
    authConfig.accessSecret,
    {
      algorithms: ["HS256"],
      issuer: "herbverse",
      audience: "herbverse-api"
    }
  );

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    !["user", "admin"].includes(decoded.role)
  ) {
    throw new Error("Invalid token payload");
  }

  return {
    userId: decoded.userId,
    role: decoded.role
  };
}

export function generateRefreshToken(): string {
  return randomBytes(64).toString("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}
