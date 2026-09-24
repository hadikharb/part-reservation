import "server-only";

import { z } from "zod";

const isProduction = process.env.NODE_ENV === "production";
const developmentDatabase =
  "postgresql://taski:taski@localhost:5432/taski?schema=public&connect_timeout=2";

const optionalUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().url().optional(),
);

const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).default(isProduction ? "" : developmentDatabase),
  APP_URL: z.string().url().default("http://localhost:3000"),
  TASKI_SECRET: z
    .string()
    .min(32)
    .default("taski-development-secret-change-me-now"),
  SESSION_COOKIE_NAME: z.string().min(1).default("taski_session"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  DEFAULT_LOCALE: z.enum(["en", "fr", "ar"]).default("en"),
  DEFAULT_TIMEZONE: z.string().min(1).default("Africa/Tunis"),
  PLATFORM_FEE_PERCENT: z.coerce.number().min(0).max(50).default(8),
  CRON_SECRET: z.string().min(24).default("taski-development-cron-secret"),
  PAYMENT_PROVIDER: z.enum(["mock", "generic"]).default("mock"),
  PAYMENT_API_BASE_URL: optionalUrl,
  PAYMENT_API_KEY: optionalString,
  PAYMENT_WEBHOOK_SECRET: optionalString,
  PAYMENT_CHECKOUT_URL: optionalUrl,
  PRO_MONTHLY_PRICE_TND: z.coerce.number().positive().default(19),
  PRO_YEARLY_PRICE_TND: z.coerce.number().positive().default(190),
  STORAGE_PROVIDER: z.enum(["local", "supabase"]).default("local"),
  STORAGE_LOCAL_PATH: z.string().default(".data/uploads"),
  SUPABASE_URL: optionalUrl,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  SUPABASE_STORAGE_BUCKET: z.string().default("taski-private"),
  MAP_PROVIDER: z.enum(["mock", "nominatim"]).default("mock"),
  NOMINATIM_BASE_URL: z.string().url().default("https://nominatim.openstreetmap.org"),
  EMAIL_PROVIDER: z.enum(["console", "resend"]).default("console"),
  EMAIL_FROM: z.string().default("Taski <hello@taski.tn>"),
  RESEND_API_KEY: optionalString,
  PUSH_PROVIDER: z.enum(["console", "webpush"]).default("console"),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().default(""),
  VAPID_PRIVATE_KEY: z.string().default(""),
  VAPID_SUBJECT: z.string().default("mailto:security@taski.tn"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

if (
  isProduction &&
  parsed.data.TASKI_SECRET === "taski-development-secret-change-me-now"
) {
  throw new Error("TASKI_SECRET must be changed in production");
}

export const env = parsed.data;
