import { formatMoney } from "../../../lib/format";

type BudgetBarProps = {
  spent: number;
  budget: number;
  deliveryBaseline?: number | null;
};

export default function BudgetBar({ spent, budget, deliveryBaseline }: BudgetBarProps) {
  const pctUsed = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
  const remaining = budget - spent;
  const baselinePct = budget > 0 && deliveryBaseline ? Math.min((deliveryBaseline / budget) * 100, 98) : null;
  const fillClass = pctUsed >= 100 ? "bg-guindilla-500" : pctUsed >= 80 ? "bg-mostaza-500" : "bg-albahaca-500";

  return (
    <div className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className={`font-bold ${remaining < 0 ? "text-guindilla-700" : "text-stone-800"}`}>
          {remaining >= 0 ? "Vas bien" : `Te pasaste por ${formatMoney(-remaining)}`}
        </span>
        <span className="money text-stone-600">
          {formatMoney(spent)} / {formatMoney(budget)}
        </span>
      </div>

      <div className="relative h-3.5 overflow-visible rounded-pill bg-stone-200">
        <div className={`h-full rounded-pill ${fillClass}`} style={{ width: `${pctUsed}%` }} />
        {baselinePct !== null && (
          <span
            className="absolute -top-1 h-[22px] w-0.5 rounded-full bg-stone-500"
            style={{ left: `calc(${baselinePct}% - 1px)` }}
            aria-hidden="true"
          />
        )}
      </div>

      {deliveryBaseline && (
        <p className="money mt-2 text-xs font-semibold text-stone-500">
          Marca gris: {formatMoney(deliveryBaseline)} hubieras gastado en delivery.
        </p>
      )}
      {budget > 0 && (
        <p className={`mt-2 text-sm ${remaining < 0 ? "text-stone-700" : "text-stone-600"}`}>
          {remaining >= 0
            ? `Te quedan ${formatMoney(remaining)} para seguir tranquilo.`
            : "No es grave, ajustamos la semana que viene."}
        </p>
      )}
    </div>
  );
}
