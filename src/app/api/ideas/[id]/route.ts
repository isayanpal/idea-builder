import { json, readJson, route } from "@/lib/http";
import { deleteIdea, getIdea, listFiles, updateIdea } from "@/lib/ideas";
import { ideaPatchSchema } from "@/lib/validation";

type Params = { id: string };

export const GET = route<Params>(async ({ params, user }) => {
  const [idea, files] = await Promise.all([
    getIdea(user, params.id),
    listFiles(user, params.id),
  ]);
  return json({ idea, files });
});

export const PATCH = route<Params>(async ({ req, params, user }) => {
  const patch = await readJson(req, ideaPatchSchema);
  return json({ idea: await updateIdea(user, params.id, patch) });
});

export const DELETE = route<Params>(async ({ params, user }) => {
  await deleteIdea(user, params.id);
});
