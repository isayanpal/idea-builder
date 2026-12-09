import { z } from "zod";

const schema = z.object({
  /** Firebase service account key, as a single JSON string. */
  FIREBASE_SERVICE_ACCOUNT: z.string().min(1),
  /** Secret used to sign session cookies. At least 32 characters. */
  SESSION_SECRET: z.string().min(32),
});

export type Env = z.infer<typeof schema>;

/**
 * Parses the Firebase service account JSON. `.env` files wrap it in single quotes,
 * and those are easy to paste into Vercel by mistake, so one pair is stripped.
 */
export function parseServiceAccount(raw: string): Record<string, unknown> {
  let text = raw.trim();
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) text = text.slice(1, -1);
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT is not valid JSON. Paste the key file as one line, without surrounding quotes.",
    );
  }
}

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
