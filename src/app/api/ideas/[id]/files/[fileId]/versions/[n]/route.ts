import { HttpError } from "@/lib/http-error";
import { json, route } from "@/lib/http";
import { deleteVersion, readVersion } from "@/lib/ideas";

type Params = { id: string; fileId: string; n: string };

export const GET = route<Params>(async ({ params, user }) => {
  const n = Number.parseInt(params.n, 10);
  if (!Number.isInteger(n) || n < 1) {
    throw new HttpError(400, "BAD_VERSION", "Version must be a positive integer");
  }
  return json(await readVersion(user, params.id, params.fileId, n));
});

export const DELETE = route<Params>(async ({ params, user }) => {
  const n = Number.parseInt(params.n, 10);
  if (!Number.isInteger(n) || n < 1) {
    throw new HttpError(400, "BAD_VERSION", "Version must be a positive integer");
  }
  await deleteVersion(user, params.id, params.fileId, n);
  return json({ ok: true });
});
