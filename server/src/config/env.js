import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  mongodbUri:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/pulse_social",
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ||
    "pulse_dev_access_secret_key_9f8e7d6c5b4a3210",
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    "pulse_dev_refresh_secret_key_0123456789abcdef",
  clientUrls: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((u) => u.trim().replace(/\/$/, ""))
    .filter(Boolean),
};
