/** Folders per page on the home grid. Divides evenly into 2, 3, 4 and 6 columns, so rows stay full. */
export const GRID_PAGE_SIZE = 12;

/** Reads a `?page=` value. Anything that is not a positive whole number means page 1. */
export function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d+$/.test(value)) return 1;
  const n = Number.parseInt(value, 10);
  return Number.isSafeInteger(n) && n >= 1 ? n : 1;
}

export interface Page<T> {
  items: T[];
  /** The page actually shown: the request, clamped into range. */
  page: number;
  totalPages: number;
}

/** Slices one page. An out-of-range request is clamped, so a stale link still shows something. */
export function paginate<T>(all: readonly T[], requested: number, size: number): Page<T> {
  const totalPages = Math.max(1, Math.ceil(all.length / size));
  const page = Math.min(Math.max(1, requested), totalPages);
  return { items: all.slice((page - 1) * size, page * size), page, totalPages };
}

export type PageSlot = number | "gap";

/**
 * Page numbers to show: always the first and last, plus `around` pages either
 * side of the current one, with "gap" where numbers are skipped.
 * A gap is only used when it hides two or more pages, so it never saves nothing.
 */
export function pageSlots(page: number, totalPages: number, around = 1): PageSlot[] {
  const wanted = new Set<number>([1, totalPages]);
  for (let p = page - around; p <= page + around; p += 1) {
    if (p >= 1 && p <= totalPages) wanted.add(p);
  }
  const sorted = [...wanted].sort((a, b) => a - b);

  const slots: PageSlot[] = [];
  for (const [i, p] of sorted.entries()) {
    const prev = sorted[i - 1];
    if (prev !== undefined) {
      if (p - prev === 2) slots.push(prev + 1);
      else if (p - prev > 2) slots.push("gap");
    }
    slots.push(p);
  }
  return slots;
}

export function pageHref(page: number): string {
  return page <= 1 ? "/ideas" : `/ideas?page=${page}`;
}
