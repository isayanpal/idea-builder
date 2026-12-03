import { json, readJson, route } from "@/lib/http";
import { createIdea, listIdeas } from "@/lib/ideas";
import { ideaCreateSchema } from "@/lib/validation";

export const GET = route(async ({ user }) => {
  return json({ ideas: await listIdeas(user) });
});

export const POST = route(async ({ req, user }) => {
  const input = await readJson(req, ideaCreateSchema);
  return json({ idea: await createIdea(user, input) }, 201);
});
