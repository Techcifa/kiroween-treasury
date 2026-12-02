"use client";
import { useState, useTransition } from "react";
import { approveRequest, rejectRequest, executeRequest } from "@/lib/actions";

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
  const [message, setMessage] = useState<string | null>(null);

  const run = (action: (id: string) => Promise<{ ok: boolean; message: string }>) => {
    startTransition(async () => {
      const result = await action(requestId);
      setMessage(result.message);
    });
  };

  if (status === "EXECUTED" || status === "REJECTED" || status === "BLOCKED") return null;
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2 flex-wrap">
        {status === "PENDING" && (
          <>
            <button
              disabled={isPending}
              onClick={() => run(approveRequest)}
              className="rounded-lg border border-emerald-500/50 px-3 py-1 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/10 disabled:opacity-50"
            >
              Approve
            </button>
            <button
              disabled={isPending}
              onClick={() => run(rejectRequest)}
              className="rounded-lg border border-red-500/50 px-3 py-1 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/10 disabled:opacity-50"
            >
              Reject
            </button>
          </>
        )}
        {canExecute && (
          <button
            disabled={isPending}
            onClick={() => run(executeRequest)}
            className="rounded-lg border border-orange-500/50 px-3 py-1 text-xs font-medium text-orange-300 transition-colors hover:bg-orange-500/10 disabled:opacity-50"
          >
            Execute
          </button>
        )}
      </div>
      {message !== null && (
        <p className={`text-xs ${message === "Executed." ? "text-emerald-400" : message.endsWith(".") && !message.includes("not") ? "text-slate-400" : "text-orange-300"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
