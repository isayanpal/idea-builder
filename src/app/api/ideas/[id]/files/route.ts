import { json, readJson, route } from "@/lib/http";
import { addFile } from "@/lib/ideas";
import { fileCreateSchema } from "@/lib/validation";

type Params = { id: string };

export const POST = route<Params>(async ({ req, params, user }) => {
  const input = await readJson(req, fileCreateSchema);
  return json({ file: await addFile(user, params.id, input) }, 201);
});
