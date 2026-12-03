"use client";

import Link from "next/link";
import type { FileMeta } from "@/lib/types";
import { useLibrary } from "./library-context";

export function FileTabs({
  ideaId,
  files,
  selectedId,
}: {
  ideaId: string;
  files: FileMeta[];
  selectedId: string | null;
}) {
  const { openUpload } = useLibrary();

  return (
    <div className="flex items-center gap-2 border-b border-line px-5 py-2">
      <nav className="flex min-w-0 flex-1 gap-1 overflow-x-auto" aria-label="Files">
        {files.map((f) => {
          const active = f.id === selectedId;
          return (
            <Link
              key={f.id}
              href={`/ideas/${ideaId}?file=${f.id}`}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-lg border px-3 py-1 text-[13px] ${
                active
                  ? "border-acc bg-soft font-medium text-acc"
                  : "border-transparent text-mut hover:text-ink"
              }`}
            >
              {f.name}
            </Link>
          );
        })}
      </nav>
      <button className="btn shrink-0" onClick={() => void openUpload([], ideaId)}>
        Add file
      </button>
    </div>
  );
}
