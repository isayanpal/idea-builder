"use client";

import { useSyncExternalStore } from "react";
import { formatDate } from "@/lib/scan";

const subscribe = () => () => {};

/**
 * A date in the reader's own locale and time zone.
 * The server cannot know either, so it renders nothing and the browser fills it in on hydration.
 * This avoids a hydration mismatch, which `suppressHydrationWarning` would only hide while
 * leaving the server's wrong-locale text on screen.
 */
export function LocalDate({ ms }: { ms: number }) {
  const text = useSyncExternalStore(
    subscribe,
    () => formatDate(ms),
    () => "",
  );
  return <time dateTime={new Date(ms).toISOString()}>{text}</time>;
}
