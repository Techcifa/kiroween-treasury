"use client";
import { useActionState } from "react";
import { login } from "@/lib/actions";

export function LoginForm() {
  const [error, formAction, isPending] = useActionState(login, null);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700/60 bg-[#1a1a2e] p-8 shadow-xl shadow-black/40">
        <div className="mb-6 text-center">
          <span className="text-5xl" aria-hidden>🏚️</span>
          <h1 className="mt-3 text-xl font-bold text-orange-400">Haunted House Fund</h1>
          <p className="mt-1 text-sm text-slate-400">Family budget · sign in to continue</p>
        </div>
        <form action={formAction} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300" htmlFor="name">Username</label>
            <input
              id="name"
              name="name"
              type="text"
              required
              autoComplete="username"
              className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-orange-500 focus:outline-none"
              placeholder="e.g. morticia"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-orange-500 focus:outline-none"
              placeholder="••••••••"
            />
          </div>
          {error !== null && (
            <p role="alert" className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-lg bg-orange-500 px-4 py-2 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
          >
            {isPending ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500">
          Seed users: morticia · gomez · wednesday · pugsley (pw = username)
        </p>
      </div>
    </div>
  );
}
