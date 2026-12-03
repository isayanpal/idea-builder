import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { isFirebaseConfigured, sessionSecret } from "./env";
import { usernameSchema } from "./validation";

export const SESSION_COOKIE = "ib_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const secretKey = () => new TextEncoder().encode(sessionSecret());

export interface Session {
  username: string;
}

export async function createSession(username: string): Promise<void> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<Session | null> {
  // Read cookies first so every page that checks the session stays dynamic.
  const store = await cookies();
  // No database means no accounts, so no session can be valid yet.
  if (!isFirebaseConfigured()) return null;
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    // Only a real, normalised username counts. This also drops old cookies from earlier builds.
    const username = usernameSchema.safeParse(payload.sub);
    if (!username.success || username.data !== payload.sub) return null;
    return { username: payload.sub };
  } catch {
    return null;
  }
}
