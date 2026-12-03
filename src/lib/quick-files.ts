import type { PickedFile } from "./read-files";
import type { FileType } from "./types";

/** A file opened in Quick view. It only ever lives in the browser tab's memory. */
export interface QuickFile {
  /** Unique within the list: dropping the same name again replaces the file. */
  name: string;
  type: FileType;
  content: string;
  size: number;
  /** Bumps when the file is replaced, so the viewer reloads it. */
  rev: number;
}

export const MAX_QUICK_FILES = 30;

/**
 * Adds dropped files to the open list. A file whose name is already open replaces it
 * in place. Returns the new list and how many files did not fit.
 */
export function mergeQuickFiles(
  current: QuickFile[],
  picked: PickedFile[],
): { files: QuickFile[]; skipped: number } {
  const files = [...current];
  let skipped = 0;

  for (const p of picked) {
    const at = files.findIndex((f) => f.name === p.name);
    if (at !== -1) {
      files[at] = { ...files[at], type: p.type, content: p.content, size: p.size, rev: files[at].rev + 1 };
    } else if (files.length >= MAX_QUICK_FILES) {
      skipped += 1;
    } else {
      files.push({ name: p.name, type: p.type, content: p.content, size: p.size, rev: 0 });
    }
  }
  return { files, skipped };
}
