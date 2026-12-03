import { HttpError } from "@/lib/http-error";
import { clientIp, json, readJson, route } from "@/lib/http";
import { burnPasswordCheck, verifyPassword } from "@/lib/password";
import { assertNotLocked, clearFailures, recordFailure } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { getPasswordHash } from "@/lib/users";
import { loginSchema } from "@/lib/validation";

export const POST = route(
  async ({ req }) => {
    const { username, password } = await readJson(req, loginSchema);
    const ip = clientIp(req);

    await assertNotLocked(ip, username);

    const hash = await getPasswordHash(username);
    let ok = false;
    if (hash) {
      ok = await verifyPassword(password, hash);
    } else {
      await burnPasswordCheck(password);
    }

    if (!ok) {
      await recordFailure(ip, username);
      // One message for unknown user and wrong password.
      throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid username or password");
    }

    await clearFailures(ip, username);
    await createSession(username);
    return json({ username });
  },
  { auth: false },
);
