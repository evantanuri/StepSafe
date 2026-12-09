import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  STEPSAFE_API_URL: z.string().url().default("https://stepsafe.stei.fun/api"),
  STEPSAFE_API_KEY: z.string().min(1).default("stepsafe_key_mitra_health_2026"),
  BERANGKATPAS_API_URL: z.string().url().default("https://tubesenamsks.stei.site"),
  BERANGKATPAS_API_KEY: z.string().default(""),
  CULINEAR_API_URL: z.string().url().default("https://thedeadliners.stei.site/api"),
  CULINEAR_API_KEY: z.string().default(""),
  UPSTREAM_TIMEOUT_MS: z.coerce.number().int().min(1000).max(20000).default(8000),
  CACHE_TTL_MS: z.coerce.number().int().min(10000).default(15 * 60 * 1000),
});

export const env = envSchema.parse(process.env);
