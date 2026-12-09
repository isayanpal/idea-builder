"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/client-api";
import { pageHref } from "@/lib/pagination";
import { ArrowLeftIcon } from "./icons";
import { useLibrary } from "./library-context";
import { ThemeToggle } from "./theme-provider";
import { IDEA_STATUSES, type Idea, type IdeaStatus } from "@/lib/types";

export function IdeaHeader({ idea }: { idea: Idea }) {
  const router = useRouter();
  const { gridPage } = useLibrary();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api(`/api/ideas/${idea.id}`, "PATCH", {
        title: String(form.get("title") ?? ""),
        status: String(form.get("status")) as IdeaStatus,
        tags: String(form.get("tags") ?? "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const ok = window.confirm(
      `Delete "${idea.title}" with all its files and versions? This cannot be undone.`,
    );
    if (!ok) return;
    setBusy(true);
    try {
      await api(`/api/ideas/${idea.id}`, "DELETE");
      router.replace("/ideas");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <form onSubmit={save} className="space-y-3 border-b border-line px-5 py-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_160px]">
          <div>
            <label className="label" htmlFor="h-title">
              Title
            </label>
            <input
              id="h-title"
              name="title"
              className="input"
              defaultValue={idea.title}
              required
              maxLength={120}
            />
          </div>
          <div>
            <label className="label" htmlFor="h-tags">
              Tags (comma separated)
            </label>
            <input id="h-tags" name="tags" className="input" defaultValue={idea.tags.join(", ")} />
          </div>
          <div>
            <label className="label" htmlFor="h-status">
              Status
            </label>
            <select id="h-status" name="status" className="input" defaultValue={idea.status}>
              {IDEA_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
        {error && <p className="error-text">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            Save
          </button>
          <button type="button" className="btn" onClick={() => setEditing(false)} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger ml-auto" onClick={remove} disabled={busy}>
            Delete idea
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <Link
          href={pageHref(gridPage)}
          className="btn h-8 shrink-0 px-2.5"
          aria-label="Back to all ideas"
          title="Back to all ideas"
        >
          <ArrowLeftIcon />
          <span className="hidden sm:inline">All ideas</span>
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">{idea.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="pill">{idea.status}</span>
            {idea.tags.map((t) => (
              <span key={t} className="pill">
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button className="btn" onClick={() => setEditing(true)}>
          Edit
        </button>
        <ThemeToggle />
      </div>
    </div>
  );
}
