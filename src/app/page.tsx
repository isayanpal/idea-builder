import Link from "next/link";
import { redirect } from "next/navigation";
import { DocsBackdrop } from "@/components/docs-backdrop";
import { ThemeToggle } from "@/components/theme-provider";
import { isFirebaseConfigured } from "@/lib/env";
import { getSession } from "@/lib/session";

function LogoMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
      <polygon points="12,2 21,7 12,12 3,7" style={{ fill: "var(--fill)" }} />
      <polygon points="3,7 12,12 12,22 3,17" style={{ fill: "color-mix(in srgb, var(--fill) 55%, var(--bg))" }} />
      <polygon points="12,12 21,7 21,17 12,22" style={{ fill: "color-mix(in srgb, var(--fill) 78%, var(--bg))" }} />
    </svg>
  );
}

const CARD =
  "flex h-full flex-col rounded-2xl border border-line bg-panel/80 p-6 shadow-xl backdrop-blur-md";

/** Public front door. Signed-in users go straight to their vault. */
export default async function LandingPage() {
  if (await getSession()) redirect("/ideas");
  const accountsReady = isFirebaseConfigured();

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <DocsBackdrop />

      <header className="relative z-20 flex items-center justify-between px-6 py-4 sm:px-10">
        <span className="flex items-center gap-2 text-base font-semibold">
          <LogoMark />
          Idea Builder
        </span>
        <ThemeToggle />
      </header>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-16 pt-4">
        <div className="w-full max-w-3xl">
          <div className="text-center">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              A private vault
              <br />
              for your ideas
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base text-mut">
              Keep HTML artifacts and Markdown plans in one place, and read them any time.
            </p>
          </div>

          <div className="mt-10 grid items-stretch gap-4 sm:grid-cols-2">
            <section className={CARD}>
              <p className="text-xs font-medium uppercase tracking-wide text-acc">Your vault</p>
              <h2 className="mt-1 text-lg font-semibold">Log in</h2>
              <div className="mt-2 flex-1 space-y-2">
                <p className="text-mut">
                  Ideas as folders, many files in each, with version history. Saved to your account
                  and private to you.
                </p>
                {!accountsReady && (
                  <p className="text-xs text-mut">
                    Accounts are not set up on this server yet. See the README.
                  </p>
                )}
              </div>
              {accountsReady ? (
                <Link href="/login" className="btn btn-primary mt-5 w-full">
                  Log in
                </Link>
              ) : (
                <button className="btn btn-primary mt-5 w-full" disabled>
                  Log in
                </button>
              )}
            </section>

            <section className={CARD}>
              <p className="text-xs font-medium uppercase tracking-wide text-acc">No account</p>
              <h2 className="mt-1 text-lg font-semibold">Quick view</h2>
              <p className="mt-2 flex-1 text-mut">
                Drop an .md or .html file and read it right away. It stays in this tab, is never
                uploaded, and is gone when you refresh.
              </p>
              <Link href="/view" className="btn mt-5 w-full">
                Open Quick view
              </Link>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
