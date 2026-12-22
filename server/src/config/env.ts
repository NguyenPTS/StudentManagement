import dotenv from "dotenv";

dotenv.config();

export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required");
  }
  return secret;
};

export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV || "development";
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
  get port() {
    return Number(process.env.PORT) || 5000;
  },
  get mongoUri() {
    return process.env.MONGODB_URI || "";
  },
  get frontendUrl() {
    return process.env.FRONTEND_URL || "http://localhost:3000";
  },
};
