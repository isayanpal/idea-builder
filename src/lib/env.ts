import { z } from "zod";

const schema = z.object({
  /** Firebase service account key, as a single JSON string. */
  FIREBASE_SERVICE_ACCOUNT: z.string().min(1),
  /** Secret used to sign session cookies. At least 32 characters. */
  SESSION_SECRET: z.string().min(32),
  /** One-time token required to create the first (and only) account. */
  SETUP_TOKEN: z.string().min(16),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** True when a Firebase service account is present. Without one, the login page says accounts are not set up yet. */
export function isFirebaseConfigured(): boolean {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT);
}

/** Needs only SESSION_SECRET, so cookies can be signed without touching Firebase. */
export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Invalid environment variables: SESSION_SECRET (needs 32+ characters)");
  }
  return secret;
}

/** Validated lazily so `next build` does not need secrets. */
export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Invalid environment variables: ${missing}`);
    }
    cached = parsed.data;
  }
  return cached;
}
