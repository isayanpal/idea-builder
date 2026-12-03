import { json, readJson, route } from "@/lib/http";
import { addVersion, deleteFile, listVersions, readVersion } from "@/lib/ideas";
import { versionCreateSchema } from "@/lib/validation";

type Params = { id: string; fileId: string };

export const GET = route<Params>(async ({ params, user }) => {
  const [current, versions] = await Promise.all([
    readVersion(user, params.id, params.fileId),
    listVersions(user, params.id, params.fileId),
  ]);
  return json({ ...current, versions });
});

/** Replace in place: saves the upload as the next version of this file. */
export const PUT = route<Params>(async ({ req, params, user }) => {
  const input = await readJson(req, versionCreateSchema);
  return json(await addVersion(user, params.id, params.fileId, input));
});

export const DELETE = route<Params>(async ({ params, user }) => {
  await deleteFile(user, params.id, params.fileId);
});
