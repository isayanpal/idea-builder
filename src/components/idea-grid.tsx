"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { GRID_PAGE_SIZE, pageHref, pageSlots, paginate } from "@/lib/pagination";
import { STATUS_DOT } from "@/lib/status-style";
import type { Idea } from "@/lib/types";
import { FolderIcon } from "./icons";
import { IsoBackdrop } from "./iso-backdrop";
import { useLibrary } from "./library-context";
import { ThemeToggle } from "./theme-provider";

const MAX_TAGS = 2;

/** One entry in the grid: the "add" tile, or an idea. */
type Item = { kind: "add" } | { kind: "idea"; idea: Idea };

function IdeaTile({ idea }: { idea: Idea }) {
  const shown = idea.tags.slice(0, MAX_TAGS);
  const extra = idea.tags.length - shown.length;

  return (
    <Link href={`/ideas/${idea.id}`} className="folder-tile" title={idea.title}>
      <FolderIcon />
      <span className="line-clamp-2 break-words text-center text-[15px] font-medium leading-snug">
        {idea.title}
      </span>
      <span className="flex items-center gap-1.5 text-xs text-mut">
        <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[idea.status] ?? "bg-mut"}`} />
        {idea.status}
      </span>
      {shown.length > 0 && (
        <span className="flex max-w-full flex-wrap justify-center gap-1">
          {shown.map((tag) => (
            <span key={tag} className="pill max-w-[8rem] bg-panel/70">
              <span className="truncate">{tag}</span>
            </span>
          ))}
          {extra > 0 && <span className="pill bg-panel/70">+{extra}</span>}
        </span>
      )}
    </Link>
  );
}

function AddTile({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="folder-tile folder-tile-add" onClick={onClick}>
      <FolderIcon add />
      <span className="text-[15px] font-medium leading-snug">Add idea</span>
      <span className="text-xs text-mut">Or drop a file anywhere</span>
    </button>
  );
}

function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  const step = "btn h-8 min-w-8 px-2.5";
  const off = `${step} pointer-events-none opacity-50`;

  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={pageHref(page - 1)} className={step} rel="prev">
          Previous
        </Link>
      ) : (
        <span className={off} aria-disabled="true">
          Previous
        </span>
      )}

      {pageSlots(page, totalPages).map((slot, i) =>
        slot === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-mut" aria-hidden>
            ...
          </span>
        ) : (
          <Link
            key={slot}
            href={pageHref(slot)}
            aria-label={`Page ${slot}`}
            aria-current={slot === page ? "page" : undefined}
            className={slot === page ? `${step} btn-primary` : step}
          >
            {slot}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link href={pageHref(page + 1)} className={step} rel="next">
          Next
        </Link>
      ) : (
        <span className={off} aria-disabled="true">
          Next
        </span>
      )}
    </nav>
  );
}

/**
 * Home of the vault: every idea as a folder, paginated. The first tile starts a new idea.
 * `requestedPage` comes from the URL (`?page=`), so Back returns to the same page.
 */
export function IdeaGrid({ requestedPage }: { requestedPage: number }) {
  const { ideas, visibleIdeas, query, setQuery, setGridPage, openUpload } = useLibrary();
  const scroller = useRef<HTMLDivElement>(null);

  const searching = query.trim() !== "";
  // The add tile is the first entry, so it takes a slot on page 1 and the rows stay full.
  const items: Item[] = [
    ...(searching ? [] : [{ kind: "add" } as const]),
    ...visibleIdeas.map((idea) => ({ kind: "idea", idea }) as const),
  ];
  const { items: pageItems, page, totalPages } = paginate(items, requestedPage, GRID_PAGE_SIZE);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    setGridPage(page);
  }, [page, setGridPage]);

  return (
    <div className="relative h-full overflow-hidden">
      <IsoBackdrop />

      <div ref={scroller} className="relative z-10 h-full overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-6xl flex-col px-6 py-8">
          <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <h1 className="mr-auto text-xl font-semibold">
              Your ideas
              <span className="ml-2 text-sm font-normal text-mut">{ideas.length}</span>
            </h1>
            <input
              className="input w-full bg-panel/85 backdrop-blur-md sm:w-64"
              type="search"
              placeholder="Search ideas or tags"
              aria-label="Search ideas"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <ThemeToggle />
          </header>

          {ideas.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-10">
              <div className="max-w-md rounded-2xl border-2 border-dashed border-line bg-panel/85 p-10 text-center backdrop-blur-md">
                <h2 className="text-lg font-semibold">Your vault is empty</h2>
                <p className="mt-2 text-mut">
                  Drop an .html artifact or a .md file anywhere on this page to create your first
                  idea.
                </p>
                <button className="btn btn-primary mt-5" onClick={() => void openUpload()}>
                  Choose files
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <p className="py-16 text-center text-mut">No ideas match &ldquo;{query.trim()}&rdquo;.</p>
          ) : (
            <>
              <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {pageItems.map((item) => (
                  <li key={item.kind === "add" ? "add" : item.idea.id} className="flex">
                    {item.kind === "add" ? (
                      <AddTile onClick={() => void openUpload()} />
                    ) : (
                      <IdeaTile idea={item.idea} />
                    )}
                  </li>
                ))}
              </ul>
              {totalPages > 1 && <Pagination page={page} totalPages={totalPages} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
