"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { SIDEBAR_COOKIE, savePref } from "@/lib/ui-prefs";
import { PanelIcon } from "./icons";

interface ShellValue {
  collapsed: boolean;
  toggle: () => void;
}

const ShellContext = createContext<ShellValue | null>(null);

export function useShell(): ShellValue {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used inside AppShell");
  return ctx;
}

/**
 * Two-column layout with a sidebar that slides in and out.
 * Used by the vault (with a login) and by Quick view (without one).
 */
export function AppShell({
  initialCollapsed,
  sidebar,
  children,
}: {
  initialCollapsed: boolean;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  const value = useMemo<ShellValue>(
    () => ({
      collapsed,
      toggle() {
        const next = !collapsed;
        setCollapsed(next);
        savePref(SIDEBAR_COOKIE, next ? "collapsed" : "open");
      },
    }),
    [collapsed],
  );

  return (
    <ShellContext.Provider value={value}>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
        {sidebar}

        <button
          className={`btn absolute left-2 top-2 z-30 hidden h-8 w-8 px-0 transition-opacity duration-300 md:inline-flex ${
            collapsed ? "opacity-100 delay-150" : "pointer-events-none opacity-0"
          }`}
          onClick={value.toggle}
          tabIndex={collapsed ? 0 : -1}
          aria-label="Show sidebar"
          title="Show sidebar"
        >
          <PanelIcon />
        </button>

        <main
          className={`min-h-0 min-w-0 flex-1 transition-[padding] duration-300 ease-out ${
            collapsed ? "md:pl-12" : "md:pl-0"
          }`}
        >
          {children}
        </main>
      </div>
    </ShellContext.Provider>
  );
}
