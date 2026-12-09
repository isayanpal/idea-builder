"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { api, errorMessage } from "@/lib/client-api";
import { formatBytes, typeFromFileName } from "@/lib/scan";
import { MAX_VERSIONS_PER_FILE, type FileMeta, type VersionMeta } from "@/lib/types";
import { LocalDate } from "./local-date";

interface SaveResult {
  unchanged: boolean;
  version: number;
}

export function FileToolbar({
  ideaId,
  file,
  versions,
  viewing,
}: {
  ideaId: string;
  file: FileMeta;
  versions: VersionMeta[];
  viewing: number;
}) {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const fileUrl = `/ideas/${ideaId}?file=${file.id}`;
  const isOld = viewing !== file.currentVersion;

  function report(result: SaveResult) {
    setMessage({
      text: result.unchanged
        ? "No changes. That file is identical to the current version."
        : `Saved as v${result.version}.`,
      error: false,
    });
    router.replace(fileUrl);
    router.refresh();
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (err) {
      setMessage({ text: errorMessage(err), error: true });
    } finally {
      setBusy(false);
    }
  }

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0];
    e.target.value = "";
    if (!chosen) return;
    if (typeFromFileName(chosen.name) !== file.type) {
      setMessage({
        text: `Choose a ${file.type === "html" ? ".html" : ".md"} file to update ${file.name}.`,
        error: true,
      });
      return;
    }
    await run(async () => {
      const content = await chosen.text();
      report(await api<SaveResult>(`/api/ideas/${ideaId}/files/${file.id}`, "PUT", { content, note: "" }));
    });
  }

  function restore() {
    return run(async () => {
      report(
        await api<SaveResult>(
          `/api/ideas/${ideaId}/files/${file.id}/versions/${viewing}/restore`,
          "POST",
        ),
      );
    });
  }

  function removeVersion(n: number) {
    if (!window.confirm(`Delete v${n} of ${file.name}? This cannot be undone.`)) return;
    return run(async () => {
      await api(`/api/ideas/${ideaId}/files/${file.id}/versions/${n}`, "DELETE");
      setMessage({ text: `Deleted v${n}.`, error: false });
      if (n === viewing) router.replace(fileUrl);
      router.refresh();
    });
  }

  function remove() {
    if (!window.confirm(`Delete ${file.name} and all its versions? This cannot be undone.`)) return;
    return run(async () => {
      await api(`/api/ideas/${ideaId}/files/${file.id}`, "DELETE");
      router.replace(`/ideas/${ideaId}`);
      router.refresh();
    });
  }

  return (
    <div className="border-b border-line">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-2">
        <p className="min-w-0 flex-1 truncate text-xs text-mut">
          <span className="font-medium text-ink">{file.name}</span>
          {" - "}v{file.currentVersion} - {formatBytes(file.size)} - updated <LocalDate ms={file.updatedAt} />
        </p>

        <input
          ref={picker}
          type="file"
          accept={file.type === "html" ? ".html,.htm" : ".md,.markdown"}
          className="sr-only"
          onChange={onPick}
          tabIndex={-1}
        />
        <button className="btn" onClick={() => picker.current?.click()} disabled={busy}>
          Update
        </button>

        <div className="relative">
          <button
            className="btn"
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen((o) => !o)}
          >
            History ({versions.length}/{MAX_VERSIONS_PER_FILE})
          </button>
          {historyOpen && (
            <div className="absolute right-0 top-full z-20 mt-1 max-h-80 w-80 overflow-y-auto rounded-xl border border-line bg-panel p-1 shadow-lg">
              <p className="px-3 py-2 text-xs text-mut">
                {versions.length} of {MAX_VERSIONS_PER_FILE} versions used.
                {versions.length >= MAX_VERSIONS_PER_FILE && " Delete one to save a new version."}
              </p>
              {versions.map((v) => {
                const isCurrent = v.n === file.currentVersion;
                const isViewing = v.n === viewing;
                return (
                  <div
                    key={v.n}
                    className={`flex items-start gap-1 rounded-lg ${isViewing ? "bg-soft" : "hover:bg-bg"}`}
                  >
                    <Link
                      href={isCurrent ? fileUrl : `${fileUrl}&v=${v.n}`}
                      onClick={() => setHistoryOpen(false)}
                      className="block min-w-0 flex-1 px-3 py-2"
                    >
                      <span className="flex items-center justify-between">
                        <span className="font-medium">
                          v{v.n}
                          {isCurrent && <span className="ml-2 text-xs text-acc">current</span>}
                        </span>
                        <span className="text-xs text-mut">{formatBytes(v.size)}</span>
                      </span>
                      <span className="block text-xs text-mut"><LocalDate ms={v.createdAt} /></span>
                      {v.note && <span className="block truncate text-xs">{v.note}</span>}
                    </Link>
                    {!isCurrent && (
                      <button
                        className="btn btn-danger mr-1 mt-1.5 h-7"
                        onClick={() => removeVersion(v.n)}
                        disabled={busy}
                        aria-label={`Delete v${v.n}`}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button className="btn btn-danger" onClick={remove} disabled={busy}>
          Delete
        </button>
      </div>

      {isOld && (
        <div className="flex flex-wrap items-center gap-3 bg-soft px-5 py-2 text-[13px]">
          <span>
            Viewing v{viewing}. Current is v{file.currentVersion}.
          </span>
          <button className="btn btn-primary h-7" onClick={restore} disabled={busy}>
            Restore this version
          </button>
          <Link href={fileUrl} className="btn h-7">
            Back to current
          </Link>
        </div>
      )}

      {message && (
        <p
          role="status"
          className={`px-5 py-2 text-[13px] ${message.error ? "error-text" : "text-ok"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
