import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { FileTabs } from "@/components/file-tabs";
import { FileToolbar } from "@/components/file-toolbar";
import { FileViewer } from "@/components/file-viewer";
import { IdeaHeader } from "@/components/idea-header";
import { HttpError } from "@/lib/http-error";
import { getIdea, listFiles, listVersions, readVersion } from "@/lib/ideas";
import { getSession } from "@/lib/session";
import { OUTLINE_COOKIE } from "@/lib/ui-prefs";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ file?: string; v?: string }>;
}

async function loadIdeaPage(user: string, id: string, fileParam?: string, versionParam?: string) {
  try {
    const [idea, files] = await Promise.all([getIdea(user, id), listFiles(user, id)]);
    const selected = files.find((f) => f.id === fileParam) ?? files[0] ?? null;
    if (!selected) return { idea, files, selected: null, versions: [], view: null };

    const versions = await listVersions(user, id, selected.id);
    const asked = Number.parseInt(versionParam ?? "", 10);
    const wanted = Number.isInteger(asked) && asked >= 1 ? asked : undefined;

    let view;
    try {
      view = await readVersion(user, id, selected.id, wanted);
    } catch (err) {
      // The requested version may have been pruned. Fall back to the current one.
      if (!(err instanceof HttpError) || err.status !== 404 || wanted === undefined) throw err;
      view = await readVersion(user, id, selected.id);
    }
    return { idea, files, selected, versions, view };
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) notFound();
    throw err;
  }
}

export default async function IdeaPage({ params, searchParams }: PageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const sp = await searchParams;
  const { idea, files, selected, versions, view } = await loadIdeaPage(
    session.username,
    id,
    sp.file,
    sp.v,
  );

  const outlineOpen = (await cookies()).get(OUTLINE_COOKIE)?.value !== "hidden";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <IdeaHeader idea={idea} />
      <FileTabs ideaId={idea.id} files={files} selectedId={selected?.id ?? null} />

      {selected && view ? (
        <>
          <FileToolbar
            ideaId={idea.id}
            file={selected}
            versions={versions}
            viewing={view.version.n}
          />
          <div className="min-h-0 flex-1">
            <FileViewer
              key={`${selected.id}-${view.version.n}`}
              type={selected.type}
              name={selected.name}
              content={view.content}
              outlineOpen={outlineOpen}
            />
          </div>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center p-8 text-center text-mut">
          This idea has no files yet. Use Add file, or drop one anywhere.
        </div>
      )}
    </div>
  );
}
