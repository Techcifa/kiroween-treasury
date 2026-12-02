import type { MinorUnits } from "../domain";

export type LimitGranularity = "daily" | "weekly" | "monthly" | "all-time" | null;

export function SpentBar({
  spent,
  limit,
  granularity = "monthly",
}: {
  spent: MinorUnits;
  limit: MinorUnits | null;
  granularity?: LimitGranularity;
}) {
  const scope =
    granularity === null
      ? "limit"
      : granularity === "all-time"
        ? "all-time budget"
        : `${granularity} limit`;
  if (limit === null || limit <= 0) {
    return <div className="text-xs text-slate-500">no {scope} set</div>;
  }
  const pct = Math.min(100, Math.round((spent / limit) * 100));
  const over = spent > limit;
  return (
    <div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-700/60">
        <div
          className={`h-full rounded-full transition-all ${over ? "bg-red-500" : pct > 80 ? "bg-orange-500" : "bg-violet-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-400">
        <span>
          {Math.round((spent / limit) * 100)}% of {scope} used
        </span>
        <span className={over ? "text-red-400" : ""}>
          {over ? "over budget" : `${((limit - spent) / 100).toFixed(2)} left`}
        </span>
      </div>
    </div>
  );
}
