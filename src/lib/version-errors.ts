import { HttpError } from "./http-error";
import { MAX_VERSIONS_PER_FILE } from "./types";

export function versionLimitError(): HttpError {
  return new HttpError(
    409,
    "VERSION_LIMIT",
    `This file already has ${MAX_VERSIONS_PER_FILE} versions. Delete one in History to save a new version.`,
  );
}

export function currentVersionError(): HttpError {
  return new HttpError(409, "CURRENT_VERSION", "The current version cannot be deleted");
}
