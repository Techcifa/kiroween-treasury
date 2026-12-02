import { POTS } from "@/lib/rules.config";
import { ensureSeeded } from "@/lib/seed";
import { DonateForm } from "./DonateForm";
import { repo } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Public donation page — supporters don't need accounts. */
export default async function DonatePage() {
  await ensureSeeded();
  const pots = await repo.listPots();
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4">
      <div className="w-full rounded-2xl border border-slate-700/60 bg-[#1a1a2e] p-8 shadow-xl shadow-black/40">
        <div className="mb-6 text-center">
          <span className="text-4xl" aria-hidden>🕸️</span>
          <h1 className="mt-2 text-xl font-bold text-purple-400">Support the project</h1>
          <p className="mt-1 text-sm text-slate-400">Every donation lands on the public ledger.</p>
        </div>
        <DonateForm pots={pots.map((p) => ({ id: p.id, name: p.name }))} />
      </div>
    </div>
  );
}
