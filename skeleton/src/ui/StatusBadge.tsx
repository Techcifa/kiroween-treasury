export type RequestStatusDisplay =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "EXECUTED"
  | "BLOCKED";

const STYLES: Record<RequestStatusDisplay, string> = {
  PENDING: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  APPROVED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  REJECTED: "bg-red-500/15 text-red-300 border-red-500/30",
  EXECUTED: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  BLOCKED: "bg-orange-500/15 text-orange-300 border-orange-500/30",
};

export function StatusBadge({ status }: { status: RequestStatusDisplay }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      {status === "BLOCKED" ? "👻 " : ""}
      {status.toLowerCase()}
    </span>
  );
}
