import "server-only";
import { db } from "./firebase";
import { HttpError } from "./http-error";

interface UserDoc {
  passwordHash: string;
  createdAt: number;
}

export async function isSetupComplete(): Promise<boolean> {
  const snap = await db().collection("meta").doc("setup").get();
  return snap.exists;
}

export async function getPasswordHash(username: string): Promise<string | null> {
  const snap = await db().collection("users").doc(username).get();
  return snap.exists ? (snap.data() as UserDoc).passwordHash : null;
}

/**
 * Creates the only account. Atomic: a second call fails even if two
 * requests race, because both read and write the same `meta/setup` doc.
 */
export async function createFirstUser(
  username: string,
  passwordHash: string,
): Promise<void> {
  const fs = db();
  const setupRef = fs.collection("meta").doc("setup");
  const userRef = fs.collection("users").doc(username);
  await fs.runTransaction(async (tx) => {
    if ((await tx.get(setupRef)).exists) {
      throw new HttpError(403, "SETUP_CLOSED", "Setup is already complete");
    }
    const now = Date.now();
    tx.set(setupRef, { completedAt: now });
    tx.set(userRef, { passwordHash, createdAt: now } satisfies UserDoc);
  });
}
