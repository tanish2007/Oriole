"use client";

import { Roboto } from "next/font/google";
import { useState } from "react";
import { signInWithGoogle } from "@/lib/auth";

type Mode = "login" | "signup";

/** Set SHOW_GOOGLE to false to hide the button. */
const SHOW_GOOGLE = true;

const roboto = Roboto({ subsets: ["latin"], weight: "500" });

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 16.03-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.3 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: Mode }) {
  const signup = mode === "signup";
  const [formError, setFormError] = useState<string | null>(null);

  async function onGoogle() {
    setFormError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not start Google sign-in.",
      );
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-[#e6dbe9] via-[#f1e4e8] to-[#e4d8e8] p-5 text-[#1c2750]">
      <div className="w-full max-w-md rounded-3xl border border-white/70 bg-[#f4f0f8]/90 p-7 shadow-xl shadow-[#1c2750]/10 sm:p-9">
        <div className="text-center">
          <div
            className="relative mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-[#9a7fb0] to-[#1c2750] shadow-lg shadow-[#1c2750]/25"
            aria-hidden
          >
            <span className="absolute inset-3.5 rounded-lg border-2 border-b-[6px] border-white/85" />
          </div>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight">
            ChoreShare
          </h1>
          <p className="mt-1 text-[#6b6590]">
            Make shared chores fair — and a little more fun.
          </p>
        </div>

        <div className="mt-7 flex flex-col gap-5">
          <h2 className="text-xl font-semibold">
            {signup ? "Create your account" : "Welcome back"}
          </h2>

          {SHOW_GOOGLE && (
            <>
              <button
                type="button"
                onClick={() => void onGoogle()}
                className={`${roboto.className} flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[#d5cde3] bg-white px-3 text-[15px] font-medium leading-5 text-[#1f1f1f] transition-colors hover:bg-[#f2f2f2] focus-visible:bg-[#ebebeb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1c2750] active:bg-[#ebebeb]`}
              >
                <GoogleLogo />
                {signup ? "Sign up with Google" : "Sign in with Google"}
              </button>
            </>
          )}

          {formError && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {formError}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
