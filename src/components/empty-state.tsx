"use client";

import { IsoBackdrop } from "./iso-backdrop";
import { ThemeToggle } from "./theme-provider";
import { useLibrary } from "./library-context";

export function EmptyState() {
  const { ideas, openUpload } = useLibrary();

  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-4 overflow-hidden p-8 text-center">
      <IsoBackdrop />
      <ThemeToggle className="absolute right-4 top-4 z-20" />
      <div className="relative z-10 max-w-md rounded-2xl border-2 border-dashed border-line bg-panel/85 p-10 backdrop-blur-md">
        <h1 className="text-lg font-semibold">
          {ideas.length === 0 ? "Your vault is empty" : "Pick an idea"}
        </h1>
        <p className="mt-2 text-mut">
          {ideas.length === 0
            ? "Drop an .html artifact or a .md file anywhere on this page to create your first idea."
            : "Choose an idea from the list, or drop a file anywhere to add one."}
        </p>
        <button className="btn btn-primary mt-5" onClick={() => void openUpload()}>
          Choose files
        </button>
      </div>
    </div>
  );
}
