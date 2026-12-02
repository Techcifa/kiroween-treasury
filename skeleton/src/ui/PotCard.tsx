import { Money } from "./Money";
import { SpentBar } from "./SpentBar";

export interface PotCardProps {
  name: string;
  balance: number; // minor units
  spentMonthly: number;
  monthlyLimit: number | null;
}

export function PotCard({ name, balance, spentMonthly, monthlyLimit }: PotCardProps) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-[#1a1a2e] p-4 shadow-lg shadow-black/30">
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold text-slate-100">{name}</h3>
        <div className="text-lg font-bold text-orange-400">
          <Money amount={balance} />
        </div>
      </div>
      <div className="mt-3">
        <SpentBar spent={spentMonthly} limit={monthlyLimit} />
      </div>
    </div>
  );
}
