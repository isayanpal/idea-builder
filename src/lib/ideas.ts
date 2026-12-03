import "server-only";
import type { DocumentReference, DocumentSnapshot } from "firebase-admin/firestore";
import { fileTypeFromName, packContent, unpackContent, type PackedContent } from "./content";
import { db } from "./firebase";
import { currentVersionError, versionLimitError } from "./version-errors";
import { HttpError } from "./http-error";
import {
  MAX_VERSIONS_PER_FILE,
  type FileMeta,
  type FileType,
  type Idea,
  type IdeaStatus,
  type VersionMeta,
} from "./types";

/*
 * Firestore layout
 *   ideas/{ideaId}                            ownerId, title, tags, status, createdAt, updatedAt
 *   ideas/{ideaId}/files/{fileId}             name, type, currentVersion, size, hash, updatedAt
 *   ideas/{ideaId}/files/{fileId}/versions/{n} n, content (gzip bytes), size, hash, note, createdAt
 * Every function takes the owner and refuses to touch another owner's data.
 */

const ideasCol = () => db().collection("ideas");

function toIdea(snap: DocumentSnapshot): Idea {
  const d = snap.data()!;
  return {
    id: snap.id,
    title: d.title,
    tags: d.tags ?? [],
    status: d.status,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

function toFile(snap: DocumentSnapshot): FileMeta {
  const d = snap.data()!;
  return {
    id: snap.id,
    name: d.name,
    type: d.type,
    currentVersion: d.currentVersion,
    size: d.size,
    updatedAt: d.updatedAt,
  };
}

async function ownedIdeaRef(owner: string, ideaId: string): Promise<DocumentReference> {
  const ref = ideasCol().doc(ideaId);
  const snap = await ref.get();
  // Same 404 for "missing" and "someone else's", so ids cannot be probed.
  if (!snap.exists || snap.get("ownerId") !== owner) {
    throw new HttpError(404, "IDEA_NOT_FOUND", "Idea not found");
  }
  return ref;
}

async function fileRefOf(
  owner: string,
  ideaId: string,
  fileId: string,
): Promise<DocumentReference> {
  const ideaRef = await ownedIdeaRef(owner, ideaId);
  const ref = ideaRef.collection("files").doc(fileId);
  if (!(await ref.get()).exists) {
    throw new HttpError(404, "FILE_NOT_FOUND", "File not found");
  }
  return ref;
}

/* ------------------------------ ideas ------------------------------ */

export async function listIdeas(owner: string): Promise<Idea[]> {
  const snap = await ideasCol().where("ownerId", "==", owner).get();
  // Sorted in memory: avoids needing a composite Firestore index.
  return snap.docs.map(toIdea).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getIdea(owner: string, ideaId: string): Promise<Idea> {
  const ref = await ownedIdeaRef(owner, ideaId);
  return toIdea(await ref.get());
}

export async function createIdea(
  owner: string,
  input: { title: string; tags: string[]; status: IdeaStatus },
): Promise<Idea> {
  const now = Date.now();
  const ref = ideasCol().doc();
  await ref.set({ ownerId: owner, ...input, createdAt: now, updatedAt: now });
  return toIdea(await ref.get());
}

export async function updateIdea(
  owner: string,
  ideaId: string,
  patch: Partial<{ title: string; tags: string[]; status: IdeaStatus }>,
): Promise<Idea> {
  const ref = await ownedIdeaRef(owner, ideaId);
  await ref.update({ ...patch, updatedAt: Date.now() });
  return toIdea(await ref.get());
}

export async function deleteIdea(owner: string, ideaId: string): Promise<void> {
  const ref = await ownedIdeaRef(owner, ideaId);
  await db().recursiveDelete(ref);
}

/* ------------------------------ files ------------------------------ */

export async function listFiles(owner: string, ideaId: string): Promise<FileMeta[]> {
  const ideaRef = await ownedIdeaRef(owner, ideaId);
  const snap = await ideaRef.collection("files").get();
  return snap.docs.map(toFile).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getFile(
  owner: string,
  ideaId: string,
  fileId: string,
): Promise<FileMeta> {
  const ref = await fileRefOf(owner, ideaId, fileId);
  return toFile(await ref.get());
}

export async function addFile(
  owner: string,
  ideaId: string,
  input: { name: string; content: string; note: string },
): Promise<FileMeta> {
  const type: FileType | null = fileTypeFromName(input.name);
  if (!type) {
    throw new HttpError(415, "UNSUPPORTED_TYPE", "Only .html and .md files are supported");
  }
  const ideaRef = await ownedIdeaRef(owner, ideaId);
  const packed = packContent(input.content);

  const filesCol = ideaRef.collection("files");
  const fileRef = filesCol.doc();
  const now = Date.now();

  await db().runTransaction(async (tx) => {
    const dup = await tx.get(filesCol.where("name", "==", input.name).limit(1));
    if (!dup.empty) {
      throw new HttpError(409, "FILE_EXISTS", "A file with this name already exists");
    }
    tx.set(fileRef, {
      name: input.name,
      type,
      currentVersion: 1,
      size: packed.size,
      hash: packed.hash,
      updatedAt: now,
    });
    tx.set(fileRef.collection("versions").doc("1"), versionDoc(1, packed, input.note, now));
    tx.update(ideaRef, { updatedAt: now });
  });

  return toFile(await fileRef.get());
}

export async function deleteFile(
  owner: string,
  ideaId: string,
  fileId: string,
): Promise<void> {
  const ref = await fileRefOf(owner, ideaId, fileId);
  await db().recursiveDelete(ref);
  await ideasCol().doc(ideaId).update({ updatedAt: Date.now() });
}

/* ----------------------------- versions ---------------------------- */

function versionDoc(n: number, packed: PackedContent, note: string, createdAt: number) {
  return { n, content: packed.data, size: packed.size, hash: packed.hash, note, createdAt };
}

export async function listVersions(
  owner: string,
  ideaId: string,
  fileId: string,
): Promise<VersionMeta[]> {
  const ref = await fileRefOf(owner, ideaId, fileId);
  const snap = await ref.collection("versions").orderBy("n", "desc").get();
  return snap.docs.map((s) => ({
    n: s.get("n"),
    size: s.get("size"),
    note: s.get("note") ?? "",
    createdAt: s.get("createdAt"),
  }));
}

/** Reads one version's text. Omit `n` for the current version. */
export async function readVersion(
  owner: string,
  ideaId: string,
  fileId: string,
  n?: number,
): Promise<{ file: FileMeta; version: VersionMeta; content: string }> {
  const ref = await fileRefOf(owner, ideaId, fileId);
  const file = toFile(await ref.get());
  const wanted = n ?? file.currentVersion;
  const vSnap = await ref.collection("versions").doc(String(wanted)).get();
  if (!vSnap.exists) throw new HttpError(404, "VERSION_NOT_FOUND", "Version not found");
  return {
    file,
    version: {
      n: vSnap.get("n"),
      size: vSnap.get("size"),
      note: vSnap.get("note") ?? "",
      createdAt: vSnap.get("createdAt"),
    },
    content: unpackContent(vSnap.get("content")),
  };
}

export type AddVersionResult = { unchanged: true; version: number } | { unchanged: false; version: number };

/** Saves new content as the next version. Identical content is a no-op. */
export async function addVersion(
  owner: string,
  ideaId: string,
  fileId: string,
  input: { content: string; note: string },
): Promise<AddVersionResult> {
  const fileRef = await fileRefOf(owner, ideaId, fileId);
  const ideaRef = ideasCol().doc(ideaId);
  const packed = packContent(input.content);
  const now = Date.now();

  const result = await db().runTransaction<AddVersionResult>(async (tx) => {
    const snap = await tx.get(fileRef);
    if (!snap.exists) throw new HttpError(404, "FILE_NOT_FOUND", "File not found");
    if (snap.get("hash") === packed.hash) {
      return { unchanged: true, version: snap.get("currentVersion") };
    }
    const stored = await tx.get(fileRef.collection("versions"));
    if (stored.size >= MAX_VERSIONS_PER_FILE) throw versionLimitError();
    const n = (snap.get("currentVersion") as number) + 1;
    tx.set(fileRef.collection("versions").doc(String(n)), versionDoc(n, packed, input.note, now));
    tx.update(fileRef, { currentVersion: n, size: packed.size, hash: packed.hash, updatedAt: now });
    tx.update(ideaRef, { updatedAt: now });
    return { unchanged: false, version: n };
  });

  return result;
}

/** Restoring never rewrites history: it saves the old content as a new version. */
export async function restoreVersion(
  owner: string,
  ideaId: string,
  fileId: string,
  n: number,
): Promise<AddVersionResult> {
  const { content } = await readVersion(owner, ideaId, fileId, n);
  return addVersion(owner, ideaId, fileId, { content, note: `Restored from v${n}` });
}

/**
 * Removes one stored version. The current version cannot be removed,
 * because the file's own metadata points at it.
 */
export async function deleteVersion(
  owner: string,
  ideaId: string,
  fileId: string,
  n: number,
): Promise<void> {
  const fileRef = await fileRefOf(owner, ideaId, fileId);
  await db().runTransaction(async (tx) => {
    const snap = await tx.get(fileRef);
    if (!snap.exists) throw new HttpError(404, "FILE_NOT_FOUND", "File not found");
    if (snap.get("currentVersion") === n) throw currentVersionError();
    const vRef = fileRef.collection("versions").doc(String(n));
    if (!(await tx.get(vRef)).exists) {
      throw new HttpError(404, "VERSION_NOT_FOUND", "Version not found");
    }
    tx.delete(vRef);
  });
}
