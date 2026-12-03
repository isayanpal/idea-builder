import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { HttpError } from "./http-error";
import { getSession } from "./session";

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Cookies are SameSite=Strict already. This is a second, independent CSRF check. */
function assertSameOrigin(req: NextRequest): void {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) {
    throw new HttpError(403, "BAD_ORIGIN", "Cross-origin request rejected");
  }
}

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

interface HandlerArgs<P> {
  req: NextRequest;
  params: P;
  /** Username of the logged-in user. Empty string on public routes. */
  user: string;
}

type Handler<P> = (args: HandlerArgs<P>) => Promise<Response | void>;

interface RouteOptions {
  /** Default true. Set false for login and signup. */
  auth?: boolean;
}

/**
 * Wraps a route handler with origin check, session check and uniform errors.
 * Every data route must go through this.
 */
export function route<P = Record<string, never>>(
  handler: Handler<P>,
  options: RouteOptions = {},
) {
  const auth = options.auth ?? true;

  return async (
    req: NextRequest,
    ctx: { params: Promise<P> },
  ): Promise<Response> => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") assertSameOrigin(req);

      let user = "";
      if (auth) {
        const session = await getSession();
        if (!session) throw new HttpError(401, "UNAUTHENTICATED", "Not logged in");
        user = session.username;
      }

      const params = (await ctx.params) ?? ({} as P);
      const res = await handler({ req, params, user });
      return res ?? new NextResponse(null, { status: 204 });
    } catch (err) {
      if (err instanceof HttpError) {
        return errorResponse(err.status, err.code, err.message);
      }
      if (err instanceof ZodError) {
        const message = err.issues
          .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
          .join("; ");
        return errorResponse(422, "VALIDATION_ERROR", message);
      }
      console.error("Unhandled route error", err);
      return errorResponse(500, "INTERNAL", "Something went wrong");
    }
  };
}

/** Parse a JSON body and validate it. Throws 400 on bad JSON and 422 on bad shape. */
export async function readJson<T>(
  req: NextRequest,
  schema: { parse: (v: unknown) => T },
): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "BAD_JSON", "Request body must be valid JSON");
  }
  return schema.parse(body);
}
