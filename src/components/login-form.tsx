"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/client-api";
import { IsoBackdrop } from "./iso-backdrop";
import { ThemeToggle } from "./theme-provider";

export function LoginForm({ mode }: { mode: "login" | "setup" | "unconfigured" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSetup = mode === "setup";
  const unconfigured = mode === "unconfigured";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api(isSetup ? "/api/auth/signup" : "/api/auth/login", "POST", {
        username: form.get("username"),
        password: form.get("password"),
        ...(isSetup ? { setupToken: form.get("setupToken") } : {}),
      });
      router.replace("/ideas");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden p-6">
      <IsoBackdrop />
      <ThemeToggle className="absolute right-4 top-4 z-20" />
      <form
        onSubmit={onSubmit}
        className="relative z-10 w-full max-w-sm space-y-4 rounded-xl border border-line bg-panel/90 p-6 shadow-xl backdrop-blur-md"
      >
        <div>
          <h1 className="text-xl font-semibold">Idea Builder</h1>
          <p className="mt-1 text-mut">
            {unconfigured
              ? "Accounts are not set up on this server yet."
              : isSetup
                ? "First run. Create the one account for this vault."
                : "Log in to your vault."}
          </p>
        </div>

        {!unconfigured && (
          <>
            {isSetup && (
              <div>
                <label className="label" htmlFor="setupToken">
                  Setup token
                </label>
                <input
                  id="setupToken"
                  name="setupToken"
                  type="password"
                  required
                  autoComplete="off"
                  className="input"
                />
                <p className="mt-1 text-xs text-mut">The SETUP_TOKEN value from your environment.</p>
              </div>
            )}

            <div>
              <label className="label" htmlFor="username">
                Username
              </label>
              <input
                id="username"
                name="username"
                required
                autoFocus
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                className="input"
              />
            </div>

            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={isSetup ? 12 : 1}
                autoComplete={isSetup ? "new-password" : "current-password"}
                className="input"
              />
              {isSetup && <p className="mt-1 text-xs text-mut">At least 12 characters.</p>}
            </div>

            {error && (
              <p role="alert" className="error-text">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? "Please wait" : isSetup ? "Create account" : "Log in"}
            </button>
          </>
        )}

        {unconfigured ? (
          <div className="space-y-2">
            <Link href="/view" className="btn w-full">
              Quick view
            </Link>
            <p className="text-center text-xs text-mut">
              Open an .md or .html file without an account. Nothing is uploaded or saved.
            </p>
          </div>
        ) : (
          <p className="text-center text-xs text-mut">
            <Link href="/" className="underline underline-offset-2 hover:text-ink">
              Back to start
            </Link>
          </p>
        )}
      </form>
    </main>
  );
}
