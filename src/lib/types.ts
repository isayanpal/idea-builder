export const IDEA_STATUSES = [
  "idea",
  "planning",
  "building",
  "shipped",
  "archived",
] as const;

export type IdeaStatus = (typeof IDEA_STATUSES)[number];

export type FileType = "html" | "md";

export interface Idea {
  id: string;
  title: string;
  tags: string[];
  status: IdeaStatus;
  createdAt: number;
  updatedAt: number;
}

export interface FileMeta {
  id: string;
  name: string;
  type: FileType;
  currentVersion: number;
  size: number;
  updatedAt: number;
}

export interface VersionMeta {
  n: number;
  size: number;
  note: string;
  createdAt: number;
}

/** Limits shared by client and server. */
export const MAX_UPLOAD_CHARS = 3_000_000;

/** Shortest password accepted at signup. Used by the form and the server. */
export const MIN_PASSWORD_LENGTH = 6;
/** Firestore documents cap at 1 MiB, so the gzipped payload must stay under this. */
export const MAX_STORED_BYTES = 950_000;
/** Hard cap. Nothing is pruned automatically: at the cap the user must delete a version first. */
export const MAX_VERSIONS_PER_FILE = 5;
