import { z } from "zod";
import { IDEA_STATUSES, MAX_UPLOAD_CHARS } from "./types";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.-]{3,32}$/, "Use 3-32 letters, numbers, dot, dash or underscore");

/** bcrypt ignores everything past 72 bytes, so reject longer passwords. */
export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters")
  .refine((p) => new TextEncoder().encode(p).length <= 72, "Use at most 72 bytes");

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(200),
});

export const signupSchema = z.object({
  setupToken: z.string().min(1).max(200),
  username: usernameSchema,
  password: passwordSchema,
});

const tagSchema = z.string().trim().min(1).max(32);

export const ideaCreateSchema = z.object({
  title: z.string().trim().min(1).max(120),
  tags: z.array(tagSchema).max(20).default([]),
  status: z.enum(IDEA_STATUSES).default("idea"),
});

export const ideaPatchSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    tags: z.array(tagSchema).max(20),
    status: z.enum(IDEA_STATUSES),
  })
  .partial();

const fileNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[^/\\]+$/, "File name cannot contain slashes");

const contentSchema = z.string().min(1).max(MAX_UPLOAD_CHARS);
const noteSchema = z.string().trim().max(200).default("");

export const fileCreateSchema = z.object({
  name: fileNameSchema,
  content: contentSchema,
  note: noteSchema,
});

export const versionCreateSchema = z.object({
  content: contentSchema,
  note: noteSchema,
});
