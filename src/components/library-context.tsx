"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { readFiles, type PickedFile, type RejectedFile } from "@/lib/read-files";
import type { Idea } from "@/lib/types";
import { UploadDialog } from "./upload-dialog";

interface DialogState {
  picked: PickedFile[];
  rejected: RejectedFile[];
  defaultIdeaId: string | null;
  /** Changes on every open so the dialog remounts with fresh state. */
  key: number;
}

interface LibraryContextValue {
  ideas: Idea[];
  username: string;
  /** Search text, shared by the sidebar and the home grid. */
  query: string;
  setQuery: (query: string) => void;
  /** `ideas` narrowed by `query` (title or tag). */
  visibleIdeas: Idea[];
  /** Page of the home grid last shown, so "Back to all ideas" returns to it. */
  gridPage: number;
  setGridPage: (page: number) => void;
  /** Opens the upload dialog. Pass files to pre-fill it, or nothing for an empty picker. */
  openUpload: (files?: File[], defaultIdeaId?: string | null) => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside LibraryProvider");
  return ctx;
}

function ideaIdFromPath(pathname: string): string | null {
  return /^\/ideas\/([^/]+)/.exec(pathname)?.[1] ?? null;
}

export function LibraryProvider({
  ideas,
  username,
  children,
}: {
  ideas: Idea[];
  username: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [dragging, setDragging] = useState(false);
  const [query, setQueryState] = useState("");
  const [gridPage, setGridPage] = useState(1);

  const setQuery = useCallback(
    (next: string) => {
      setQueryState(next);
      // A new search starts from the first page of the home grid.
      if (window.location.pathname === "/ideas" && window.location.search !== "") {
        router.replace("/ideas");
      }
    },
    [router],
  );

  const visibleIdeas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ideas;
    return ideas.filter(
      (i) => i.title.toLowerCase().includes(q) || i.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [ideas, query]);

  const openUpload = useCallback(
    async (files: File[] = [], defaultIdeaId: string | null = null) => {
      const { picked, rejected } = await readFiles(files);
      setDialog({ picked, rejected, defaultIdeaId, key: Date.now() });
    },
    [],
  );

  // Drop a file anywhere in the app to start an upload. Dropping on an idea page
  // defaults the target to that idea.
  useEffect(() => {
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files") ?? false;
    let depth = 0;

    const onEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth += 1;
      setDragging(true);
    };
    const onLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const onOver = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length > 0) void openUpload(files, ideaIdFromPath(window.location.pathname));
    };

    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("dragover", onOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [openUpload]);

  const value = useMemo(
    () => ({ ideas, username, query, setQuery, visibleIdeas, gridPage, setGridPage, openUpload }),
    [ideas, username, query, setQuery, visibleIdeas, gridPage, openUpload],
  );

  return (
    <LibraryContext.Provider value={value}>
      {children}

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-bg/80 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-acc bg-panel px-10 py-8 text-center">
            <p className="text-lg font-semibold">Drop to add to your vault</p>
            <p className="mt-1 text-mut">.html or .md files</p>
          </div>
        </div>
      )}

      {dialog && (
        <UploadDialog
          key={dialog.key}
          initialPicked={dialog.picked}
          initialRejected={dialog.rejected}
          defaultIdeaId={dialog.defaultIdeaId ?? ideaIdFromPath(pathname)}
          onClose={() => setDialog(null)}
        />
      )}
    </LibraryContext.Provider>
  );
}
