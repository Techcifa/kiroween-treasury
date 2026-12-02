"use client";
import { useActionState } from "react";
import { publicDonate } from "@/lib/actions";

export function DonateForm({ pots }: { pots: { id: string; name: string }[] }) {
  const [error, formAction, isPending] = useActionState(publicDonate, null);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="potId">Fund a budget line</label>
        <select id="potId" name="potId" required
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-purple-500 focus:outline-none">
          {pots.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="amount">Amount ($)</label>
        <input id="amount" name="amount" type="number" min="1" step="0.01" required
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-purple-500 focus:outline-none"
          placeholder="e.g. 25.00" />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="from">Your name</label>
        <input id="from" name="from" type="text" placeholder="Anonymous"
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-purple-500 focus:outline-none" />
      </div>
      {error !== null && (
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-300">{error}</p>
      )}
      <button type="submit" disabled={isPending}
        className="w-full rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60">
        {isPending ? "Donating…" : "Donate"}
      </button>
    </form>
  );
}
