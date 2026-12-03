"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { mergeQuickFiles, MAX_QUICK_FILES, type QuickFile } from "@/lib/quick-files";
import { readFiles } from "@/lib/read-files";
import { formatBytes } from "@/lib/scan";
import { AppShell } from "./app-shell";
import { FileViewer } from "./file-viewer";
import { IsoBackdrop } from "./iso-backdrop";
import { SidebarFrame } from "./sidebar-frame";
import { ThemeToggle } from "./theme-provider";

/**
 * Open .md and .html files without an account. Everything happens in this browser tab:
 * files are read with the File API and kept in React state. Nothing is sent to the
 * server, and a refresh clears it all.
 */
export function QuickView() {
  const [files, setFiles] = useState<QuickFile[]>([]);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const selected = files.find((f) => f.name === selectedName) ?? files[0] ?? null;

  const open = useCallback(
    async (list: File[]) => {
      if (list.length === 0) return;
      const { picked, rejected } = await readFiles(list);
      const merged = mergeQuickFiles(files, picked);
      setFiles(merged.files);
      if (picked.length > 0) setSelectedName(picked[picked.length - 1].name);

      const problems = rejected.map((r) => `${r.name}: ${r.reason}`);
      if (merged.skipped > 0) {
        problems.push(`${merged.skipped} file(s) not opened. The limit is ${MAX_QUICK_FILES} open files.`);
      }
      setNotice(problems.length > 0 ? problems.join(" ") : null);
    },
    [files],
  );

  // Drop a file anywhere on the page.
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
      void open(Array.from(e.dataTransfer?.files ?? []));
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
  }, [open]);

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = "";
    void open(chosen);
  }

  function close(name: string) {
    setFiles((current) => current.filter((f) => f.name !== name));
  }

  const choose = () => picker.current?.click();

  const sidebar = (
    <SidebarFrame
      title="Quick view"
      href="/view"
      action={
        <button className="btn btn-primary" onClick={choose}>
          Open
        </button>
      }
      footer={
        <>
          <span className="text-xs text-mut">Not saved</span>
          <Link href="/login" className="btn h-7 text-xs">
            Log in
          </Link>
        </>
      }
    >
      <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-3" aria-label="Open files">
        {files.length === 0 ? (
          <p className="px-2 py-4 text-mut">No files open. Drop one anywhere.</p>
        ) : (
          <ul className="space-y-0.5">
            {files.map((f) => {
              const active = f.name === selected?.name;
              return (
                <li key={f.name} className="flex items-center gap-1">
                  <button
                    data-closes-drawer
                    onClick={() => setSelectedName(f.name)}
                    aria-current={active ? "true" : undefined}
                    className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-left ${active ? "bg-soft" : "hover:bg-bg"}`}
                  >
                    <span className="block truncate font-medium">{f.name}</span>
                    <span className="block text-xs text-mut">
                      {f.type === "html" ? "HTML" : "Markdown"} - {formatBytes(f.size)}
                    </span>
                  </button>
                  <button
                    className="btn h-7 w-7 shrink-0 px-0 text-mut"
                    onClick={() => close(f.name)}
                    aria-label={`Close ${f.name}`}
                    title="Close file"
                  >
                    &times;
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </SidebarFrame>
  );

  return (
    <div className="flex h-dvh flex-col">
      <div className="relative flex shrink-0 items-center justify-center bg-soft px-16 py-2 text-center text-xs text-acc">
        Quick view: files stay in this tab and are gone after a refresh. Nothing is uploaded.
        <ThemeToggle className="absolute right-3 top-1/2 -translate-y-1/2" />
      </div>
      {notice && (
        <div
          role="status"
          className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-1.5"
        >
          <p className="error-text">{notice}</p>
          <button className="btn h-6 px-2 text-xs" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      <AppShell initialCollapsed={false} sidebar={sidebar}>
        {selected ? (
          <div className="flex h-full min-h-0 flex-col">
            <div className="flex shrink-0 items-center gap-3 border-b border-line px-5 py-2">
              <p className="min-w-0 flex-1 truncate text-xs text-mut">
                <span className="font-medium text-ink">{selected.name}</span>
                {" - "}
                {formatBytes(selected.size)}
              </p>
              <button className="btn h-7 text-xs" onClick={() => close(selected.name)}>
                Close file
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <FileViewer
                key={`${selected.name}-${selected.rev}`}
                type={selected.type}
                name={selected.name}
                content={selected.content}
                outlineOpen
              />
            </div>
          </div>
        ) : (
          <div className="relative flex h-full flex-col items-center justify-center overflow-hidden p-8 text-center">
            <IsoBackdrop />
            <div className="relative z-10 max-w-md rounded-2xl border-2 border-dashed border-line bg-panel/85 p-10 backdrop-blur-md">
              <h1 className="text-lg font-semibold">Quick view</h1>
              <p className="mt-2 text-mut">
                Drop an .html or .md file anywhere to read it. Nothing is uploaded or saved, and it
                disappears when you refresh.
              </p>
              <button className="btn btn-primary mt-5" onClick={choose}>
                Choose files
              </button>
            </div>
          </div>
        )}
      </AppShell>

      <input
        ref={picker}
        type="file"
        multiple
        accept=".html,.htm,.md,.markdown"
        className="sr-only"
        onChange={onPick}
        tabIndex={-1}
      />

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-bg/80 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-acc bg-panel px-10 py-8 text-center">
            <p className="text-lg font-semibold">Drop to view</p>
            <p className="mt-1 text-mut">.html or .md files. Nothing is uploaded.</p>
          </div>
        </div>
      )}
    </div>
  );
}
