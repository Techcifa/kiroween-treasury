"use client";
import { useActionState } from "react";
import { requestPayout } from "@/lib/actions";
import type { PotView } from "@treasury/skeleton/services";
import { formatMoney } from "@treasury/skeleton/domain";

export function PayoutForm({
  pots,
  categories,
  payees,
}: {
  pots: PotView[];
  categories: Record<string, string[]>;
  payees: Record<string, string[]>;
}) {
  const [message, formAction, isPending] = useActionState(requestPayout, null);
  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4">
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="potId">Budget line</label>
        <select id="potId" name="potId" required
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-purple-500 focus:outline-none">
          {pots.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatMoney(p.balance)} left</option>)}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="amount">Amount ($)</label>
        <input id="amount" name="amount" type="number" min="0.01" step="0.01" required
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-purple-500 focus:outline-none"
          placeholder="e.g. 150.00" />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="payee">Payee</label>
        <input id="payee" name="payee" type="text" required list="payee-suggestions"
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-purple-500 focus:outline-none"
          placeholder="Who to pay?" />
        <datalist id="payee-suggestions">
          {Object.values(payees).flat().map((p) => <option key={p} value={p} />)}
        </datalist>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="category">Category</label>
        <input id="category" name="category" type="text" list="cat-suggestions"
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-purple-500 focus:outline-none"
          placeholder="e.g. equipment" />
        <datalist id="cat-suggestions">
          {Object.values(categories).flat().map((c) => <option key={c} value={c} />)}
        </datalist>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="note">Note</label>
        <input id="note" name="note" type="text"
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-purple-500 focus:outline-none"
          placeholder="Budget line reference" />
      </div>
      {message !== null && (
        <p className={`rounded-lg border px-3 py-2 text-sm ${message.startsWith("Blocked") ? "border-orange-500/40 bg-orange-950/30 text-orange-300" : "border-emerald-500/40 bg-emerald-950/30 text-emerald-300"}`}>
          {message.startsWith("Blocked") ? "👻 " : "✓ "}{message}
        </p>
      )}
      <button type="submit" disabled={isPending}
        className="w-full rounded-lg bg-purple-600 px-4 py-2 font-semibold text-white transition hover:bg-purple-700 disabled:opacity-60">
        {isPending ? "Submitting…" : "Request payout"}
      </button>
    </form>
  );
}
