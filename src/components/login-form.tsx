"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/client-api";
import { MIN_PASSWORD_LENGTH } from "@/lib/types";
import { IsoBackdrop } from "./iso-backdrop";
import { ThemeToggle } from "./theme-provider";

export function LoginForm({ unconfigured }: { unconfigured: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSignup, setIsSignup] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api(isSignup ? "/api/auth/signup" : "/api/auth/login", "POST", {
        username: form.get("username"),
        password: form.get("password"),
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
              : isSignup
                ? "Create an account to start your own vault."
                : "Log in to your vault."}
          </p>
        </div>

        {!unconfigured && (
          <>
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
                minLength={isSignup ? MIN_PASSWORD_LENGTH : 1}
                autoComplete={isSignup ? "new-password" : "current-password"}
                className="input"
              />
              {isSignup && <p className="mt-1 text-xs text-mut">At least {MIN_PASSWORD_LENGTH} characters.</p>}
            </div>

            {error && (
              <p role="alert" className="error-text">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? "Please wait" : isSignup ? "Create account" : "Log in"}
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
            <button
              type="button"
              onClick={() => {
                setIsSignup((v) => !v);
                setError(null);
              }}
              className="underline underline-offset-2 hover:text-ink"
            >
              {isSignup ? "Have an account? Log in" : "New here? Create an account"}
            </button>
            {" · "}
            <Link href="/" className="underline underline-offset-2 hover:text-ink">
              Back to start
            </Link>
          </p>
        )}
      </form>
    </main>
  );
}
