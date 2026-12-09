import { z } from "zod";
import { IDEA_STATUSES, MAX_UPLOAD_CHARS, MIN_PASSWORD_LENGTH } from "./types";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  // Starts and ends with a letter or number: Firestore rejects document IDs like "__x__".
  .regex(
    /^[a-z0-9][a-z0-9_.-]{1,30}[a-z0-9]$/,
    "Use 3-32 letters, numbers, dot, dash or underscore. Start and end with a letter or number",
  );

/** bcrypt ignores everything past 72 bytes, so reject longer passwords. */
export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
  .refine((p) => new TextEncoder().encode(p).length <= 72, "Use at most 72 bytes");

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(200),
});

export const signupSchema = z.object({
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
