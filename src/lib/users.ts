import "server-only";
import { db } from "./firebase";
import { HttpError } from "./http-error";

interface UserDoc {
  passwordHash: string;
  createdAt: number;
}

export async function getPasswordHash(username: string): Promise<string | null> {
  const snap = await db().collection("users").doc(username).get();
  return snap.exists ? (snap.data() as UserDoc).passwordHash : null;
}

/** Firestore gRPC status code for "document already exists". */
const ALREADY_EXISTS = 6;

/**
 * Creates an account. `create()` fails if the document exists, so two
 * requests racing for the same username cannot both win.
 * Usernames are lowercased by `usernameSchema`, so uniqueness is case-insensitive.
 */
export async function createUser(username: string, passwordHash: string): Promise<void> {
  try {
    await db()
      .collection("users")
      .doc(username)
      .create({ passwordHash, createdAt: Date.now() } satisfies UserDoc);
  } catch (err) {
    if ((err as { code?: number }).code === ALREADY_EXISTS) {
      throw new HttpError(409, "USERNAME_TAKEN", "That username is taken");
    }
    throw err;
  }
}
