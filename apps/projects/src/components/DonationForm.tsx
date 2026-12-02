"use client";
import { useActionState } from "react";
import { recordDonation } from "@/lib/actions";
import type { PotView } from "@treasury/skeleton/services";
import { formatMoney } from "@treasury/skeleton/domain";

export function DonationForm({ pots }: { pots: PotView[] }) {
  const [error, formAction, isPending] = useActionState(recordDonation, null);
  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4">
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="don-pot">Budget line</label>
        <select id="don-pot" name="potId" required
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-orange-500 focus:outline-none">
          {pots.map((p) => <option key={p.id} value={p.id}>{p.name} · {formatMoney(p.balance)}</option>)}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="don-amount">Amount ($)</label>
        <input id="don-amount" name="amount" type="number" min="0.01" step="0.01" required
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
          placeholder="e.g. 100.00" />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="don-from">From</label>
        <input id="don-from" name="from" type="text"
          className="w-full rounded-lg border border-slate-600 bg-slate-800/50 px-3 py-2 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
          placeholder="Sponsor / donor name" />
      </div>
      {error !== null && (
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-950/30 px-3 py-2 text-sm text-red-300">{error}</p>
      )}
      <button type="submit" disabled={isPending}
        className="w-full rounded-lg bg-orange-500 px-4 py-2 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60">
        {isPending ? "Recording…" : "Record donation"}
      </button>
    </form>
  );
}
