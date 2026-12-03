"use client";

import { useEffect, useRef } from "react";
import { activeItem, type OutlineItem } from "@/lib/outline";

/** "On this page" tree for the open file. Click a heading to jump to it. */
export function OutlinePanel({
  items,
  activeIndex,
  onJump,
  onHide,
}: {
  items: OutlineItem[];
  activeIndex: number;
  onJump: (index: number) => void;
  onHide: () => void;
}) {
  const current = activeItem(items, activeIndex);
  const base = Math.min(...items.map((i) => i.level));
  const list = useRef<HTMLUListElement>(null);

  // Keep the highlighted entry visible in long outlines.
  useEffect(() => {
    list.current?.querySelector('[aria-current="location"]')?.scrollIntoView({ block: "nearest" });
  }, [current]);

  return (
    <aside
      aria-label="On this page"
      className="hidden w-64 shrink-0 flex-col border-l border-line bg-panel lg:flex"
    >
      <div className="flex items-center justify-between px-4 pb-2 pt-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-mut">On this page</h2>
        <button className="btn h-6 px-2 text-xs" onClick={onHide}>
          Hide
        </button>
      </div>
      <ul ref={list} className="min-h-0 flex-1 space-y-px overflow-y-auto px-2 pb-4">
        {items.map((item) => {
          const active = item.index === current;
          return (
            <li key={item.index}>
              <button
                onClick={() => onJump(item.index)}
                aria-current={active ? "location" : undefined}
                title={item.text}
                style={{ paddingLeft: 10 + (item.level - base) * 14 }}
                className={`block w-full truncate rounded-md border-l-2 py-1 pr-2 text-left text-[13px] transition-colors ${
                  active
                    ? "border-acc bg-soft font-medium text-ink"
                    : "border-transparent text-mut hover:bg-bg hover:text-ink"
                }`}
              >
                {item.text}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
