import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { HttpError } from "@/lib/http-error";
import { clientIp, json, readJson, route } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { assertNotLocked, recordFailure } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { createFirstUser, isSetupComplete } from "@/lib/users";
import { signupSchema } from "@/lib/validation";

function tokensMatch(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Creates the one and only account. Needs the SETUP_TOKEN from the server
 * environment, and closes forever once an account exists.
 */
export const POST = route(
  async ({ req }) => {
    const { setupToken, username, password } = await readJson(req, signupSchema);
    const ip = clientIp(req);

    if (await isSetupComplete()) {
      throw new HttpError(403, "SETUP_CLOSED", "Setup is already complete");
    }

    await assertNotLocked(ip, "__setup__");
    if (!tokensMatch(setupToken, env().SETUP_TOKEN)) {
      await recordFailure(ip, "__setup__");
      throw new HttpError(403, "BAD_SETUP_TOKEN", "Invalid setup token");
    }

    await createFirstUser(username, await hashPassword(password));
    await createSession(username);
    return json({ username }, 201);
  },
  { auth: false },
);
