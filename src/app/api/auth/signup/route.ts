import { clientIp, json, readJson, route } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { assertNotLocked, recordFailure } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { createUser } from "@/lib/users";
import { signupSchema } from "@/lib/validation";

/** Key for the per-IP signup throttle. Not a real username, so it cannot clash with one. */
const SIGNUP_BUCKET = "signup";

/**
 * Open signup. Anyone can create an account with a username and password.
 * Each attempt counts against a per-IP limit, so one address cannot mass-create accounts.
 */
export const POST = route(
  async ({ req }) => {
    const { username, password } = await readJson(req, signupSchema);
    const ip = clientIp(req);

    await assertNotLocked(ip, SIGNUP_BUCKET);
    await recordFailure(ip, SIGNUP_BUCKET);

    await createUser(username, await hashPassword(password));
    await createSession(username);
    return json({ username }, 201);
  },
  { auth: false },
);
