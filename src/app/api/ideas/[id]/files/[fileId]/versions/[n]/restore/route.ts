import { HttpError } from "@/lib/http-error";
import { json, route } from "@/lib/http";
import { restoreVersion } from "@/lib/ideas";

type Params = { id: string; fileId: string; n: string };

export const POST = route<Params>(async ({ params, user }) => {
  const n = Number.parseInt(params.n, 10);
  if (!Number.isInteger(n) || n < 1) {
    throw new HttpError(400, "BAD_VERSION", "Version must be a positive integer");
  }
  return json(await restoreVersion(user, params.id, params.fileId, n));
});
