import { scanContent, typeFromFileName } from "./scan";
import { MAX_UPLOAD_CHARS, type FileType } from "./types";

export interface PickedFile {
  name: string;
  type: FileType;
  content: string;
  size: number;
  title: string | null;
  tags: string[];
  warnings: string[];
}

export interface RejectedFile {
  name: string;
  reason: string;
}

/** Reads dropped or chosen files in the browser. Nothing is uploaded yet. */
export async function readFiles(
  list: File[],
): Promise<{ picked: PickedFile[]; rejected: RejectedFile[] }> {
  const picked: PickedFile[] = [];
  const rejected: RejectedFile[] = [];

  for (const file of list) {
    const type = typeFromFileName(file.name);
    if (!type) {
      rejected.push({ name: file.name, reason: "Only .html and .md files are supported" });
      continue;
    }
    const content = await file.text();
    if (content.trim().length === 0) {
      rejected.push({ name: file.name, reason: "File is empty" });
      continue;
    }
    if (content.length > MAX_UPLOAD_CHARS) {
      rejected.push({ name: file.name, reason: "File is too large" });
      continue;
    }
    const scan = scanContent(type, content);
    picked.push({
      name: file.name,
      type,
      content,
      size: new Blob([content]).size,
      title: scan.title,
      tags: scan.tags,
      warnings: scan.warnings,
    });
  }

  return { picked, rejected };
}
