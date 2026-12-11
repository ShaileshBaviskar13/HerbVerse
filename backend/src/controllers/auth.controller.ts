
import type {
  Request,
  Response,
  CookieOptions
} from "express";

import User from "../models/User.js";

import { authConfig } from "../config/auth.js";
import { ApiError } from "../utils/ApiError.js";

import {
  registerSchema,
  loginSchema
} from "../validators/auth.validator.js";

import {
  registerUser,
  loginUser,
  refreshSession,
  logoutUser
} from "../services/auth.service.js";

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth"
  };
}

function setRefreshCookie(
  res: Response,
  token: string
) {
  res.cookie(
    authConfig.cookieName,
    token,
    {
      ...cookieOptions(),
      maxAge: authConfig.refreshTokenExpiryMs
    }
  );
}

function readRefreshCookie(req: Request): string {
  const token = req.cookies?.[authConfig.cookieName];

  return typeof token === "string" ? token : "";
}

export async function register(
  req: Request,
  res: Response
) {
  const input = registerSchema.parse(req.body);

  const result = await registerUser(input);

  setRefreshCookie(res, result.refreshToken);

  res.status(201).json({
    success: true,
    message: "Registration successful",
    data: {
      user: result.user,
      accessToken: result.accessToken
    }
  });
}

export async function login(
  req: Request,
  res: Response
) {
  const input = loginSchema.parse(req.body);

  const result = await loginUser(input);

  setRefreshCookie(res, result.refreshToken);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: {
      user: result.user,
      accessToken: result.accessToken
    }
  });
}

export async function refresh(
  req: Request,
  res: Response
) {
  const result = await refreshSession(
    readRefreshCookie(req)
  );

  setRefreshCookie(res, result.refreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken: result.accessToken
    }
  });
}

export async function logout(
  req: Request,
  res: Response
) {
  await logoutUser(readRefreshCookie(req));

  res.clearCookie(
    authConfig.cookieName,
    cookieOptions()
  );

  res.status(200).json({
    success: true,
    message: "Logout successful"
  });
}

export async function getMe(
  req: Request,
  res: Response
) {
  const user = await User.findById(
    req.user?.userId
  ).select(
    "name email role avatar createdAt lastLoginAt"
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt
      }
    }
  });
}
