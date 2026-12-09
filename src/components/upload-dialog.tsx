"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ChangeEvent } from "react";
import { api, errorMessage } from "@/lib/client-api";
import { readFiles, type PickedFile, type RejectedFile } from "@/lib/read-files";
import { formatBytes } from "@/lib/scan";
import { IDEA_STATUSES, type FileMeta, type Idea, type IdeaStatus } from "@/lib/types";
import { useLibrary } from "./library-context";
import { Spinner } from "./spinner";

function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim().slice(0, 32))
    .filter(Boolean)
    .slice(0, 20);
}

function stripExtension(name: string): string {
  return name.replace(/\.(html?|md|markdown)$/i, "");
}

interface Props {
  initialPicked: PickedFile[];
  initialRejected: RejectedFile[];
  defaultIdeaId: string | null;
  onClose: () => void;
}

export function UploadDialog({ initialPicked, initialRejected, defaultIdeaId, onClose }: Props) {
  const router = useRouter();
  const { ideas } = useLibrary();

  const startIdeaId = ideas.find((i) => i.id === defaultIdeaId)?.id ?? ideas[0]?.id ?? "";
  const [picked, setPicked] = useState(initialPicked);
  const [rejected, setRejected] = useState(initialRejected);
  const [mode, setMode] = useState<"new" | "existing">(
    ideas.some((i) => i.id === defaultIdeaId) ? "existing" : "new",
  );
  const [title, setTitle] = useState(
    initialPicked[0]?.title ?? stripExtension(initialPicked[0]?.name ?? ""),
  );
  const [tags, setTags] = useState(initialPicked[0]?.tags.join(", ") ?? "");
  const [status, setStatus] = useState<IdeaStatus>("idea");
  const [ideaId, setIdeaId] = useState(startIdeaId);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [navigating, startNavigation] = useTransition();
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existing, setExisting] = useState<{ ideaId: string; files: FileMeta[] } | null>(null);
  const createdIdeaId = useRef<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  // Stay open, still showing the loader, until the new page has finished loading.
  useEffect(() => {
    if (submitted && !navigating) onClose();
  }, [submitted, navigating, onClose]);

  // Load the target idea's files so each upload can say "update" or "add".
  useEffect(() => {
    if (mode !== "existing" || !ideaId) return;
    let cancelled = false;
    api<{ files: FileMeta[] }>(`/api/ideas/${ideaId}`)
      .then((r) => !cancelled && setExisting({ ideaId, files: r.files }))
      .catch(() => !cancelled && setExisting({ ideaId, files: [] }));
    return () => {
      cancelled = true;
    };
  }, [mode, ideaId]);

  const loadingExisting = mode === "existing" && !!ideaId && existing?.ideaId !== ideaId;
  const existingFiles = existing?.ideaId === ideaId ? existing.files : [];

  async function addMore(e: ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? []);
    e.target.value = "";
    const result = await readFiles(list);
    setPicked((prev) => [
      ...prev.filter((p) => !result.picked.some((n) => n.name === p.name)),
      ...result.picked,
    ]);
    setRejected((prev) => [...prev, ...result.rejected]);
  }

  function removePicked(name: string) {
    setPicked((prev) => prev.filter((p) => p.name !== name));
  }

  async function submit() {
    if (picked.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      let targetId = ideaId;
      let knownFiles = existingFiles;

      if (mode === "new") {
        if (!createdIdeaId.current) {
          setProgress("Creating idea");
          const res = await api<{ idea: Idea }>("/api/ideas", "POST", {
            title: title.trim(),
            tags: parseTags(tags),
            status,
          });
          createdIdeaId.current = res.idea.id;
        }
        targetId = createdIdeaId.current;
        knownFiles = [];
      }

      let lastFileId: string | null = null;
      for (const [i, p] of picked.entries()) {
        setProgress(
          picked.length > 1 ? `Saving ${p.name} (${i + 1} of ${picked.length})` : `Saving ${p.name}`,
        );
        const match = knownFiles.find((f) => f.name === p.name);
        if (match) {
          await api(`/api/ideas/${targetId}/files/${match.id}`, "PUT", { content: p.content, note });
          lastFileId = match.id;
        } else {
          const res = await api<{ file: FileMeta }>(`/api/ideas/${targetId}/files`, "POST", {
            name: p.name,
            content: p.content,
            note,
          });
          lastFileId = res.file.id;
        }
      }

      setProgress("Opening your file");
      setSubmitted(true);
      startNavigation(() => {
        router.push(`/ideas/${targetId}${lastFileId ? `?file=${lastFileId}` : ""}`);
        router.refresh();
      });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const canSubmit =
    picked.length > 0 &&
    !busy &&
    !loadingExisting &&
    (mode === "new" ? title.trim().length > 0 : !!ideaId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add files"
        aria-busy={busy}
        className="relative flex max-h-[90dvh] w-full max-w-xl flex-col rounded-xl border border-line bg-panel"
      >
        {busy && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-xl bg-panel/90 px-6 text-center backdrop-blur-sm"
          >
            <span className="text-acc">
              <Spinner size={28} />
            </span>
            <span className="max-w-full truncate text-mut">{progress}</span>
          </div>
        )}
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-base font-semibold">Add to your vault</h2>
          <button className="btn h-8 w-8 p-0" onClick={onClose} disabled={busy} aria-label="Close">
            &times;
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-4">
          <section>
            <div className="mb-2 flex items-center justify-between">
              <span className="label mb-0">Files</span>
              <label className="btn h-7 cursor-pointer text-xs">
                Choose files
                <input
                  type="file"
                  multiple
                  accept=".html,.htm,.md,.markdown"
                  className="sr-only"
                  onChange={addMore}
                />
              </label>
            </div>

            {picked.length === 0 && (
              <p className="rounded-lg border border-dashed border-line p-4 text-center text-mut">
                Choose or drop .html and .md files.
              </p>
            )}

            <ul className="space-y-2">
              {picked.map((p) => {
                const match = existingFiles.find((f) => f.name === p.name);
                return (
                  <li key={p.name} className="rounded-lg border border-line p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="text-xs text-mut">
                          {p.type === "html" ? "HTML" : "Markdown"} - {formatBytes(p.size)}
                          {mode === "existing" && !loadingExisting && (
                            <>
                              {" - "}
                              <span className="text-acc">
                                {match
                                  ? `updates existing file (v${match.currentVersion} to v${match.currentVersion + 1})`
                                  : "new file"}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <button
                        className="text-xs text-mut hover:text-danger"
                        onClick={() => removePicked(p.name)}
                        disabled={busy}
                      >
                        Remove
                      </button>
                    </div>
                    {p.warnings.map((w) => (
                      <p key={w} className="mt-2 rounded-md bg-soft px-2 py-1 text-xs text-acc">
                        {w}
                      </p>
                    ))}
                  </li>
                );
              })}
              {rejected.map((r, i) => (
                <li key={`${r.name}-${i}`} className="error-text rounded-lg border border-line p-3">
                  {r.name}: {r.reason}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            <div className="flex gap-2" role="radiogroup" aria-label="Destination">
              <button
                role="radio"
                aria-checked={mode === "new"}
                className={`btn flex-1 ${mode === "new" ? "border-acc text-acc" : ""}`}
                onClick={() => setMode("new")}
                disabled={busy}
              >
                New idea
              </button>
              <button
                role="radio"
                aria-checked={mode === "existing"}
                className={`btn flex-1 ${mode === "existing" ? "border-acc text-acc" : ""}`}
                onClick={() => setMode("existing")}
                disabled={busy || ideas.length === 0}
              >
                Existing idea
              </button>
            </div>

            {mode === "new" ? (
              <>
                <div>
                  <label className="label" htmlFor="up-title">
                    Title
                  </label>
                  <input
                    id="up-title"
                    className="input"
                    value={title}
                    maxLength={120}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="up-tags">
                      Tags (comma separated)
                    </label>
                    <input
                      id="up-tags"
                      className="input"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="up-status">
                      Status
                    </label>
                    <select
                      id="up-status"
                      className="input"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as IdeaStatus)}
                    >
                      {IDEA_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="label" htmlFor="up-idea">
                  Idea
                </label>
                <select
                  id="up-idea"
                  className="input"
                  value={ideaId}
                  onChange={(e) => setIdeaId(e.target.value)}
                >
                  {ideas.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="label" htmlFor="up-note">
                Version note (optional)
              </label>
              <input
                id="up-note"
                className="input"
                value={note}
                maxLength={200}
                placeholder="What changed?"
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </section>

          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <button className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={!canSubmit}>
            {busy ? (
              <>
                <Spinner size={14} />
                Saving
              </>
            ) : mode === "new" ? (
              "Create idea"
            ) : (
              "Save"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
