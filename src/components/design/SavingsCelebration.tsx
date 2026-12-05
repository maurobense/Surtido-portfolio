import { formatMoney } from "../../../lib/format";
import Canasto from "./Canasto";

type SavingsCelebrationProps = {
  month: string;
  spent: number;
  deliveryBaseline: number | null;
};

export default function SavingsCelebration({ month, spent, deliveryBaseline }: SavingsCelebrationProps) {
  if (deliveryBaseline === null) {
    return (
      <section className="rounded-lg border border-stone-200 bg-surface p-8 shadow-sm">
        <div className="flex items-center gap-5">
          <Canasto variant="happy" size="md" />
          <div>
            <p className="micro-label mb-2 text-stone-500">{month} · vs. pedir delivery</p>
            <h2 className="font-display text-[32px] font-semibold leading-tight text-stone-800">Todavía no hay nada que comparar</h2>
            <p className="mt-2 max-w-xl text-sm font-medium text-stone-600">
              Cargá una referencia de delivery en Surtido y este panel te muestra el ahorro del mes.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const savings = deliveryBaseline - spent;
  const isEven = Math.abs(savings) < 1;

  if (savings > 0) {
    return (
      <section className="relative overflow-hidden rounded-lg bg-gradient-to-br from-tomate-500 via-tomate-600 to-albahaca-600 p-8 text-white shadow-glow-tomate sm:p-10">
        <span className="pointer-events-none absolute -right-5 -top-8 text-[128px] leading-none opacity-15" aria-hidden="true">
          🎉
        </span>
        <p className="micro-label mb-3 text-white/85">{month} · vs. pedir delivery</p>
        <h2 className="font-display text-[44px] font-semibold leading-none sm:text-[52px]">
          Ahorraste <span className="money">{formatMoney(savings)}</span>
        </h2>
        <p className="mt-4 max-w-xl text-[15px] font-semibold text-white/90">
          Gastaste {formatMoney(spent)} en Surtido. Pedir lo mismo por delivery te salía {formatMoney(deliveryBaseline)}.
          Groso.
        </p>
        <div className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-pill bg-white/15 px-4 text-sm font-bold text-white">
          <i className="ph-bold ph-trend-up text-base" aria-hidden="true" />
          Plata que no se fue en pedidos
        </div>
      </section>
    );
  }

  if (isEven) {
    return (
      <section className="rounded-lg border border-stone-200 bg-stone-100 p-8 sm:p-10">
        <p className="micro-label mb-3 text-stone-500">{month} · vs. pedir delivery</p>
        <h2 className="font-display text-[40px] font-semibold leading-tight text-stone-800">Empate técnico</h2>
        <p className="mt-3 max-w-xl text-[15px] font-medium text-stone-600">
          Gastaste casi lo mismo que un mes típico de delivery, pero comiste mejor y no hiciste ni un pedido. La próxima,
          a bajarlo un poco más.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-stone-200 bg-surface p-8 shadow-sm sm:p-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Canasto variant="encouraging" size="md" />
        <div>
          <p className="micro-label mb-2 text-stone-500">{month} · vs. pedir delivery</p>
          <h2 className="font-display text-[32px] font-semibold leading-tight text-stone-800">
            Este mes gastaste <span className="money">{formatMoney(Math.abs(savings))}</span> más
          </h2>
          <p className="mt-3 max-w-xl text-[15px] font-medium text-stone-600">
            Pasa. Fue por poco, y ya sabés qué lo empujó. La semana que viene la das vuelta, sin drama.
          </p>
        </div>
      </div>
    </section>
  );
}
