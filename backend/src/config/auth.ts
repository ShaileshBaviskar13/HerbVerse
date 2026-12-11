
export const authConfig = {
  accessTokenExpiry: "15m" as const,

  refreshTokenExpiryMs:
    7 * 24 * 60 * 60 * 1000,

  cookieName: "herbverse_refresh",

  bcryptRounds: 12,

  get accessSecret(): string {
    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret || secret.length < 32) {
      throw new Error(
        "JWT_ACCESS_SECRET must contain at least 32 characters"
      );
    }

    return secret;
  }
};