export type PeriodGranularity = "daily" | "weekly" | "monthly" | "all-time";

/**
 * A stable string key identifying the period a date falls into.
 * "all-time" always maps to "all".
 */
export function periodKey(date: Date, granularity: PeriodGranularity): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  switch (granularity) {
    case "daily":
      return `${y}-${m}-${d}`;
    case "weekly": {
      const day = date.getUTCDay(); // 0=Sun
      const mondayOffset = (day + 6) % 7; // days since Monday
      const monday = new Date(date.getTime() - mondayOffset * 86_400_000);
      return `${monday.getUTCFullYear()}-${String(monday.getUTCMonth() + 1).padStart(2, "0")}-W${String(
        monday.getUTCDate(),
      ).padStart(2, "0")}`;
    }
    case "monthly":
      return `${y}-${m}`;
    case "all-time":
      return "all";
  }
}

/** Snapshot key: "<potId>:<granularity>:<periodKey>". */
export function snapshotKey(potId: string, granularity: string, key: string): string {
  return `${potId}:${granularity}:${key}`;
}
