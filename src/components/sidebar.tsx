"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { api } from "@/lib/client-api";
import { useLibrary } from "./library-context";
import { SidebarFrame } from "./sidebar-frame";

const STATUS_DOT: Record<string, string> = {
  idea: "bg-mut",
  planning: "bg-info",
  building: "bg-acc",
  shipped: "bg-ok",
  archived: "bg-line",
};

export function Sidebar() {
  const { ideas, username, openUpload } = useLibrary();
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ideas;
    return ideas.filter(
      (i) => i.title.toLowerCase().includes(q) || i.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [ideas, query]);

  async function logout() {
    await api("/api/auth/logout", "POST");
    router.replace("/");
    router.refresh();
  }

  return (
    <SidebarFrame
      action={
        <button className="btn btn-primary" onClick={() => void openUpload()}>
          Add
        </button>
      }
      footer={
        <>
          <span className="truncate text-xs text-mut">{username}</span>
          <button className="btn h-7 text-xs" onClick={logout}>
            Log out
          </button>
        </>
      }
    >
      <div className="px-4 py-3">
        <input
          className="input"
          type="search"
          placeholder="Search ideas or tags"
          aria-label="Search ideas"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-2" aria-label="Ideas">
        {visible.length === 0 ? (
          <p className="px-2 py-4 text-mut">
            {ideas.length === 0 ? "No ideas yet. Drop a file to start." : "No matches."}
          </p>
        ) : (
          <ul className="space-y-0.5">
            {visible.map((idea) => {
              const active = pathname === `/ideas/${idea.id}`;
              return (
                <li key={idea.id}>
                  <Link
                    href={`/ideas/${idea.id}`}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-lg px-3 py-2 ${active ? "bg-soft" : "hover:bg-bg"}`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[idea.status] ?? "bg-mut"}`}
                        title={idea.status}
                      />
                      <span className="truncate font-medium">{idea.title}</span>
                    </span>
                    {idea.tags.length > 0 && (
                      <span className="mt-0.5 block truncate pl-4 text-xs text-mut">
                        {idea.tags.join(", ")}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </SidebarFrame>
  );
}
