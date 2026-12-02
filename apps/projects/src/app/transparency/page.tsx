import { treasury, repo } from "@/lib/db";
import { LedgerTable } from "@treasury/skeleton/ui";
import { formatMoney } from "@treasury/skeleton/domain";
import { POTS } from "@/lib/rules.config";
import { ensureSeeded } from "@/lib/seed";
import Link from "next/link";

export const dynamic = "force-dynamic";

/**
 * Public transparency page. No login, no secrets: every inflow and
 * outflow, pot balances, and raised vs. spent.
 */
export default async function TransparencyPage() {
  await ensureSeeded();
  const [entries, potViews, users] = await Promise.all([
    repo.listEntries(),
    treasury.potViews(),
    repo.listUsers(),
  ]);
  const potNames = new Map(POTS.map((p) => [p.id, p.name]));
  const userNames = new Map(users.map((u) => [u.id, u.name]));
  const raised = entries.filter((e) => e.direction === "IN").reduce((s, e) => s + e.amountMinor, 0);
  const spent = entries.filter((e) => e.direction === "OUT").reduce((s, e) => s + e.amountMinor, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16">
      <header className="py-8 text-center">
        <span className="text-4xl" aria-hidden>🕯️</span>
        <h1 className="mt-2 text-2xl font-bold text-orange-400">Project Funds — Public Ledger</h1>
        <p className="mt-1 text-sm text-slate-400">
          Every donation and payout, in the open. Maintained by the Crypt Keeper.
        </p>
      </header>

      <div className="mb-8 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4 text-center">
          <p className="text-xs text-slate-400">Raised</p>
          <p className="mt-1 text-xl font-bold text-emerald-400">{formatMoney(raised)}</p>
        </div>
        <div className="rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4 text-center">
          <p className="text-xs text-slate-400">Spent</p>
          <p className="mt-1 text-xl font-bold text-orange-400">{formatMoney(spent)}</p>
        </div>
        <div className="rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4 text-center">
          <p className="text-xs text-slate-400">Remaining</p>
          <p className="mt-1 text-xl font-bold text-purple-400">{formatMoney(raised - spent)}</p>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Budget lines</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {potViews.map((pot) => (
            <div key={pot.id} className="rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4">
              <p className="text-sm text-slate-300">{pot.name}</p>
              <p className="mt-1 font-bold text-slate-100">{formatMoney(pot.balance)}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Full ledger</h2>
        <LedgerTable
          entries={entries}
          potName={(id) => potNames.get(id) ?? id}
          userName={(id) => (id === null ? "—" : (userNames.get(id) ?? id))}
        />
      </section>

      <p className="mt-8 text-center text-xs text-slate-500">
        Team members can <Link href="/login" className="text-purple-400 hover:text-purple-300">sign in</Link> ·
        {" "}<Link href="/donate" className="text-purple-400 hover:text-purple-300">donate</Link>
      </p>
    </div>
  );
}
