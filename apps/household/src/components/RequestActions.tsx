"use client";
import { approveRequest, rejectRequest, executeRequest } from "@/lib/actions";
import { useTransition } from "react";

export function RequestActions({
  requestId,
  status,
  canExecute,
}: {
  requestId: string;
  status: string;
  canExecute: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  if (status === "EXECUTED" || status === "REJECTED" || status === "BLOCKED") return null;
  return (
    <div className="flex gap-2 flex-wrap">
      {(status === "PENDING") && (
        <>
          <button
            disabled={isPending}
            onClick={() => startTransition(() => { void approveRequest(requestId); })}
            className="rounded-lg border border-emerald-500/50 px-3 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50 transition-colors"
          >
            Approve
          </button>
          <button
            disabled={isPending}
            onClick={() => startTransition(() => { void rejectRequest(requestId); })}
            className="rounded-lg border border-red-500/50 px-3 py-1 text-xs font-medium text-red-300 hover:bg-red-500/10 disabled:opacity-50 transition-colors"
          >
            Reject
          </button>
        </>
      )}
      {canExecute && (
        <button
          disabled={isPending}
          onClick={() => startTransition(() => { void executeRequest(requestId); })}
          className="rounded-lg border border-orange-500/50 px-3 py-1 text-xs font-medium text-orange-300 hover:bg-orange-500/10 disabled:opacity-50 transition-colors"
        >
          Execute
        </button>
      )}
    </div>
  );
}
