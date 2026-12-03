import "server-only";
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { HttpError } from "./http-error";
import { MAX_STORED_BYTES, type FileType } from "./types";

export function fileTypeFromName(name: string): FileType | null {
  const lower = name.toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";
  if (lower.endsWith(".md") || lower.endsWith(".markdown")) return "md";
  return null;
}

export interface PackedContent {
  data: Buffer;
  /** Size of the original text in bytes. */
  size: number;
  hash: string;
}

export function packContent(text: string): PackedContent {
  const raw = Buffer.from(text, "utf8");
  const data = gzipSync(raw, { level: 9 });
  if (data.length > MAX_STORED_BYTES) {
    throw new HttpError(
      413,
      "FILE_TOO_LARGE",
      "File is too large to store even after compression",
    );
  }
  return {
    data,
    size: raw.length,
    hash: createHash("sha256").update(raw).digest("hex"),
  };
}

export function unpackContent(data: Uint8Array): string {
  return gunzipSync(data).toString("utf8");
}
