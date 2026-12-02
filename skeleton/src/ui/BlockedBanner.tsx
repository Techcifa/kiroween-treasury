export interface BlockedBannerProps {
  title?: string;
  reasons: string[];
}

/**
 * Shown whenever the rules engine blocks a payment.
 * The ghost is the universal "no money moved" signal.
 */
export function BlockedBanner({
  title = "Payment blocked",
  reasons,
}: BlockedBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-orange-500/40 bg-orange-950/40 p-4"
    >
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden>👻</span>
        <div>
          <p className="font-semibold text-orange-300">{title}</p>
          <p className="text-xs text-orange-400/80">No money moved. The rules are the rules.</p>
        </div>
      </div>
      {reasons.length > 0 && (
        <ul className="mt-3 space-y-1 pl-10 text-sm text-slate-200">
          {reasons.map((reason, i) => (
            <li key={i} className="list-disc list-inside marker:text-orange-500">
              {reason}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
