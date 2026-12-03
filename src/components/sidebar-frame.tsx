"use client";

import Link from "next/link";
import { useState, type MouseEvent, type ReactNode } from "react";
import { useShell } from "./app-shell";
import { PanelIcon } from "./icons";

/**
 * The sliding sidebar chrome: mobile top bar and drawer, desktop collapse button.
 * What goes inside (idea list, file list) is up to the caller.
 */
export function SidebarFrame({
  title = "Idea Builder",
  href = "/ideas",
  action,
  footer,
  children,
}: {
  title?: string;
  href?: string;
  /** A button shown next to the title, for example "Add". */
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { collapsed, toggle } = useShell();
  const [open, setOpen] = useState(false);

  // Following a link (or an item marked data-closes-drawer) inside the drawer closes it on phones.
  function closeOnLink(e: MouseEvent) {
    if ((e.target as HTMLElement).closest("a,[data-closes-drawer]")) setOpen(false);
  }

  return (
    <>
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-line px-3 md:hidden">
        <button className="btn" onClick={() => setOpen(true)} aria-label="Open menu">
          Menu
        </button>
        <span className="font-semibold">{title}</span>
        <div className="min-w-14 text-right">{action}</div>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <aside
        inert={collapsed && !open}
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col border-r border-line bg-panel transition-[transform,margin] duration-300 ease-out md:static md:z-auto md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "md:-ml-72" : "md:ml-0"}`}
      >
        <div className="flex items-center justify-between px-4 pt-4">
          <Link href={href} className="text-base font-semibold" onClick={() => setOpen(false)}>
            {title}
          </Link>
          <div className="hidden items-center gap-2 md:flex">
            {action}
            <button
              className="btn h-8 w-8 px-0"
              onClick={toggle}
              aria-label="Hide sidebar"
              title="Hide sidebar"
            >
              <PanelIcon />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col" onClick={closeOnLink}>
          {children}
        </div>

        {footer && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3">
            {footer}
          </div>
        )}
      </aside>
    </>
  );
}
