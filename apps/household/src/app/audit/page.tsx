import { currentUser } from "@/lib/session";
import { treasury } from "@/lib/db";
import { POTS } from "@/lib/rules.config";
import { LedgerTable } from "@treasury/skeleton/ui";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  await ensureSeeded();
  const user = await currentUser();
  if (user === null) redirect("/login");
  const entries = await treasury.auditTrail(500);
  const users = await treasury.users();
  const potNames = new Map(POTS.map((p) => [p.id, p.name]));
  const userNames = new Map(users.map((u) => [u.id, u.name]));

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8">
      <div className="mb-6 flex items-center gap-4">
        <Link href="/" className="text-sm text-purple-400 hover:text-purple-300">← Dashboard</Link>
        <h1 className="text-lg font-bold text-orange-400">Audit trail</h1>
      </div>
      <LedgerTable
        entries={entries}
        potName={(id) => potNames.get(id) ?? id}
        userName={(id) => (id === null ? "—" : (userNames.get(id) ?? id))}
      />
    </div>
  );
}
