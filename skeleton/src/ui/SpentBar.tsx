import type { MinorUnits } from "../domain";

export function SpentBar({
  spent,
  limit,
}: {
  spent: MinorUnits;
  limit: MinorUnits | null;
}) {
  if (limit === null || limit <= 0) {
    return <div className="text-xs text-slate-400">no monthly limit</div>;
  }
  const pct = Math.min(100, Math.round((spent / limit) * 100));
  const over = spent > limit;
  return (
    <div>
      <div className="h-2 w-full rounded-full bg-slate-700/60 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${over ? "bg-red-500" : pct > 80 ? "bg-orange-500" : "bg-violet-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-400">
        <span>
          {Math.round((spent / limit) * 100)}% of limit used
        </span>
        <span className={over ? "text-red-400" : ""}>
          {over ? "over limit" : `${((limit - spent) / 100).toFixed(2)} left`}
        </span>
      </div>
    </div>
  );
}
