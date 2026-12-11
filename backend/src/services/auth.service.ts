
import bcrypt from "bcryptjs";

import User from "../models/User.js";
import Session from "../models/Session.js";

import { authConfig } from "../config/auth.js";
import { ApiError } from "../utils/ApiError.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashToken
} from "../utils/tokens.js";

import type {
  RegisterInput,
  LoginInput
} from "../validators/auth.validator.js";

async function createSession(
  userId: string,
  role: "user" | "admin"
) {
  const accessToken = generateAccessToken({
    userId,
    role
  });

  const refreshToken = generateRefreshToken();

  await Session.create({
    userId,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(
      Date.now() + authConfig.refreshTokenExpiryMs
    )
  });

  return {
    accessToken,
    refreshToken
  };
}

export async function registerUser(
  input: RegisterInput
) {
  const existingUser = await User.findOne({
    email: input.email
  });

  if (existingUser) {
    throw new ApiError(
      409,
      "Email is already registered"
    );
  }

  const passwordHash = await bcrypt.hash(
    input.password,
    authConfig.bcryptRounds
  );

  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: "user"
  });

  const tokens = await createSession(
    user._id.toString(),
    "user"
  );

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    },
    ...tokens
  };
}

export async function loginUser(
  input: LoginInput
) {
  const user = await User.findOne({
    email: input.email
  }).select("+passwordHash");

  if (!user || !user.isActive) {
    throw new ApiError(
      401,
      "Invalid email or password"
    );
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new ApiError(
      401,
      "Invalid email or password"
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await createSession(
    user._id.toString(),
    user.role as "user" | "admin"
  );

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    },
    ...tokens
  };
}

export async function refreshSession(
  refreshToken: string
) {
  if (!refreshToken) {
    throw new ApiError(
      401,
      "Refresh token is required"
    );
  }

  const session = await Session.findOne({
    tokenHash: hashToken(refreshToken),
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  });

  if (!session) {
    throw new ApiError(
      401,
      "Invalid or expired session"
    );
  }

  const user = await User.findById(session.userId);

  if (!user || !user.isActive) {
    throw new ApiError(401, "Invalid user");
  }

  const newRefreshToken = generateRefreshToken();

  const updatedSession =
    await Session.findOneAndUpdate(
      {
        _id: session._id,
        tokenHash: hashToken(refreshToken),
        revokedAt: null,
        expiresAt: { $gt: new Date() }
      },
      {
        $set: {
          tokenHash: hashToken(newRefreshToken),
          expiresAt: new Date(
            Date.now() +
            authConfig.refreshTokenExpiryMs
          )
        }
      },
      { new: true }
    );

  if (!updatedSession) {
    throw new ApiError(
      401,
      "Session is no longer valid"
    );
  }

  return {
    accessToken: generateAccessToken({
      userId: user._id.toString(),
      role: user.role as "user" | "admin"
    }),

    refreshToken: newRefreshToken
  };
}

export async function logoutUser(
  refreshToken: string
) {
  if (!refreshToken) return;

  await Session.updateOne(
    {
      tokenHash: hashToken(refreshToken),
      revokedAt: null
    },
    {
      $set: {
        revokedAt: new Date()
      }
    }
  );
}
