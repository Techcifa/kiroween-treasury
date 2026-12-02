import { Money } from "./Money";
import { SpentBar, type LimitGranularity } from "./SpentBar";
import type { MinorUnits } from "../domain";

export interface PotCardProps {
  name: string;
  balance: MinorUnits;
  spent: MinorUnits;
  limit: MinorUnits | null;
  granularity?: LimitGranularity;
}

export function PotCard({ name, balance, spent, limit, granularity }: PotCardProps) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4 shadow-lg shadow-black/30">
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold text-slate-100">{name}</h3>
        <div className="text-lg font-bold text-orange-400">
          <Money amount={balance} />
        </div>
      </div>
      <div className="mt-3">
        <SpentBar spent={spent} limit={limit} {...(granularity === undefined ? {} : { granularity })} />
      </div>
    </div>
  );
}
