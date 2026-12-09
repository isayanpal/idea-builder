import "server-only";
import { createHash } from "node:crypto";
import { db } from "./firebase";
import { HttpError } from "./http-error";

const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;

interface AttemptDoc {
  failures: number;
  windowStart: number;
  lockedUntil: number;
}

/**
 * Keyed by IP plus username (or a bucket name such as "signup"), so an attacker
 * cannot lock a real user out from a different IP. Serverless has no shared
 * memory, so state lives in Firestore.
 */
function attemptRef(ip: string, username: string) {
  const id = createHash("sha256").update(`${ip}|${username}`).digest("hex");
  return db().collection("loginAttempts").doc(id);
}

export async function assertNotLocked(ip: string, username: string): Promise<void> {
  const snap = await attemptRef(ip, username).get();
  const data = snap.data() as AttemptDoc | undefined;
  if (data && data.lockedUntil > Date.now()) {
    const minutes = Math.ceil((data.lockedUntil - Date.now()) / 60_000);
    throw new HttpError(
      429,
      "TOO_MANY_ATTEMPTS",
      `Too many attempts. Try again in ${minutes} min`,
    );
  }
}

export async function recordFailure(ip: string, username: string): Promise<void> {
  const ref = attemptRef(ip, username);
  await db().runTransaction(async (tx) => {
    const now = Date.now();
    const snap = await tx.get(ref);
    const prev = snap.data() as AttemptDoc | undefined;
    const fresh = !prev || now - prev.windowStart > LOCK_MS;
    const failures = fresh ? 1 : prev.failures + 1;
    tx.set(ref, {
      failures,
      windowStart: fresh ? now : prev.windowStart,
      lockedUntil: failures >= MAX_FAILURES ? now + LOCK_MS : 0,
    } satisfies AttemptDoc);
  });
}

export async function clearFailures(ip: string, username: string): Promise<void> {
  await attemptRef(ip, username).delete();
}
