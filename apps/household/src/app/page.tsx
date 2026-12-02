import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { treasury } from "@/lib/db";
import { POTS, CATEGORIES, PAYEES } from "@/lib/rules.config";
import { PotCard, LedgerTable, StatusBadge, BlockedBanner } from "@treasury/skeleton/ui";
import { formatMoney } from "@treasury/skeleton";
import { RequestForm } from "@/components/RequestForm";
import { RequestActions } from "@/components/RequestActions";
import { DepositForm } from "@/components/DepositForm";
import { logout } from "@/lib/actions";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  await ensureSeeded();
  const user = await currentUser();
  if (user === null) redirect("/login");

  const [potViews, requestViews, auditTrail] = await Promise.all([
    treasury.potViews(),
    treasury.requestViews(),
    treasury.auditTrail(20),
  ]);

  const potNames = new Map(POTS.map((p) => [p.id, p.name]));
  const users = await treasury.users();
  const userNames = new Map(users.map((u) => [u.id, u.name]));

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      {/* Header */}
      <header className="flex items-center justify-between py-6">
        <div className="flex items-center gap-3">
          <span className="text-3xl" aria-hidden>🏚️</span>
          <div>
            <h1 className="font-display text-2xl font-bold text-orange-400">Haunted House Fund</h1>
            <p className="text-xs text-slate-400">
              Welcome, {user.name} · <span className="text-purple-400">{user.role.toLowerCase()}</span>
            </p>
          </div>
        </div>
        <form action={logout}>
          <button type="submit" className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:border-orange-500/60 hover:text-orange-300 transition-colors">
            Sign out
          </button>
        </form>
      </header>

      {/* Pots */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Budget pots</h2>
          <p className="text-xs text-slate-500">what's left this month</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {potViews.map((pot) => (
            <PotCard
              key={pot.id}
              name={pot.name}
              balance={pot.balance}
              spent={pot.spent}
              limit={pot.limit}
              granularity={pot.limitGranularity}
            />
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Request a spend */}
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Request a spend</h2>
          <RequestForm pots={potViews} categories={CATEGORIES} payees={PAYEES} />
        </section>

        {/* Deposit (owners only) */}
        {user.role === "OWNER" && (
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Add funds</h2>
            <DepositForm pots={potViews} />
          </section>
        )}
      </div>

      {/* Pending requests */}
      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
          Requests
        </h2>
        {requestViews.length === 0 ? (
          <p className="text-slate-500 text-sm">Nothing pending.</p>
        ) : (
          <div className="space-y-3">
            {requestViews.map((view) => (
              <div key={view.request.id} className="rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={view.request.status as "PENDING" | "APPROVED" | "REJECTED" | "EXECUTED" | "BLOCKED"} />
                      <span className="font-semibold text-orange-400">{formatMoney(view.request.amountMinor)}</span>
                      <span className="text-slate-300">→ {view.potName}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {view.request.category} · {view.request.payee}
                      {view.request.note ? ` · ${view.request.note}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Requested by {view.requesterName} ·{" "}
                      {view.requiredApprovals === 0
                        ? "no approval needed"
                        : `${view.approvalsCount}/${view.requiredApprovals} approval(s)`}
                    </p>                  </div>
                  {user.role === "OWNER" && (
                    <RequestActions
                      requestId={view.request.id}
                      status={view.request.status}
                      canExecute={view.readyToExecute}
                    />
                  )}
                </div>
                {view.request.status === "BLOCKED" && view.evaluation.length > 0 && (
                  <div className="mt-3">
                    <BlockedBanner reasons={view.evaluation.map((v) => v.message)} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Audit trail */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Audit trail</h2>
          <a href="/audit" className="text-xs text-purple-400 hover:text-purple-300">view all →</a>
        </div>
        <LedgerTable
          entries={auditTrail}
          potName={(id) => potNames.get(id) ?? id}
          userName={(id) => (id === null ? "—" : (userNames.get(id) ?? id))}
        />
      </section>
    </div>
  );
}
