import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Sidebar } from "@/components/sidebar";
import { LibraryProvider } from "@/components/library-context";
import { listIdeas } from "@/lib/ideas";
import { getSession } from "@/lib/session";
import { SIDEBAR_COOKIE } from "@/lib/ui-prefs";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const ideas = await listIdeas(session.username);
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "collapsed";

  return (
    <LibraryProvider ideas={ideas} username={session.username}>
      <div className="flex h-dvh flex-col">
        <AppShell initialCollapsed={collapsed} sidebar={<Sidebar />}>
          {children}
        </AppShell>
      </div>
    </LibraryProvider>
  );
}
