import { IdeaGrid } from "@/components/idea-grid";
import { parsePage } from "@/lib/pagination";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { page } = await searchParams;
  return <IdeaGrid requestedPage={parsePage(page)} />;
}
