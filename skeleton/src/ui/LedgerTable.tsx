import { formatMoney } from "../domain";
import type { LedgerEntryRecord } from "../services/repository";

export interface LedgerTableProps {
  entries: LedgerEntryRecord[];
  potName?: (potId: string) => string;
  userName?: (userId: string | null) => string;
}

export function LedgerTable({ entries, potName, userName }: LedgerTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-700/60">
      <table className="w-full text-sm">
        <thead className="bg-slate-800/50 text-left text-xs uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-3 py-2">When</th>
            <th className="px-3 py-2">Pot</th>
            <th className="px-3 py-2">Category</th>
            <th className="px-3 py-2">Payee / source</th>
            <th className="px-3 py-2 text-right">Amount</th>
            <th className="px-3 py-2">By</th>
            <th className="px-3 py-2">Note</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {entries.map((e) => (
            <tr key={e.id} className="hover:bg-slate-800/30">
              <td className="whitespace-nowrap px-3 py-2 text-slate-400">
                {e.createdAt.toLocaleString()}
              </td>
              <td className="px-3 py-2">{potName?.(e.potId) ?? e.potId}</td>
              <td className="px-3 py-2">{e.category}</td>
              <td className="px-3 py-2">{e.payee}</td>
              <td
                className={`whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums ${
                  e.direction === "IN" ? "text-emerald-400" : "text-orange-400"
                }`}
              >
                {e.direction === "IN" ? "+" : "−"}
                {formatMoney(e.amountMinor)}
              </td>
              <td className="px-3 py-2 text-slate-400">
                {e.actorId === null ? "—" : userName?.(e.actorId) ?? e.actorId}
              </td>
              <td className="max-w-48 truncate px-3 py-2 text-slate-400">{e.note}</td>
            </tr>
          ))}
          {entries.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-6 text-center text-slate-500">
                Nothing yet. The crypt is empty.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
