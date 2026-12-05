import Link from "next/link";
import { getPlanForMonth } from "../../../lib/services/monthlyPlan";
import { listPurchases } from "../../../lib/services/purchases";
import { getSpendByCategory } from "../../../lib/services/budget";
import { categoryLabels, formatMoney, monthLabel, startOfMonth } from "../../../lib/format";
import type { FoodCategory } from "@prisma/client";
import BudgetBar from "../../components/design/BudgetBar";
import SavingsCelebration from "../../components/design/SavingsCelebration";

function parseMonthParam(month?: string): Date {
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split("-").map(Number);
    return new Date(y, m - 1, 1);
  }
  return startOfMonth(new Date());
}

function monthParamOf(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default async function PresupuestoPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const params = await searchParams;
  const monthStart = parseMonthParam(params.month);
  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
  const prevMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1);
  const nextMonth = monthEnd;

  const [plan, purchases, spendByCategory] = await Promise.all([
    getPlanForMonth(monthStart),
    listPurchases(monthStart, monthEnd),
    getSpendByCategory(monthStart, monthEnd),
  ]);

  const totalSpent = purchases.reduce((sum, p) => sum + Number(p.totalCost), 0);
  const budget = plan ? Number(plan.budgetAmount) : 0;
  const deliveryBaseline = plan?.deliveryBaselineEstimate ? Number(plan.deliveryBaselineEstimate) : null;
  const visibleMonth = monthLabel(monthStart);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="micro-label mb-2 text-tomate-600">Presupuesto</p>
          <h1 className="font-display text-[40px] font-semibold leading-tight capitalize text-ink">{visibleMonth}</h1>
          <p className="mt-2 text-base font-medium text-stone-600">La foto del mes, sin sermón y con el delivery como referencia real.</p>
        </div>
        <div className="flex gap-2 text-sm font-bold">
          <Link
            href={`/presupuesto?month=${monthParamOf(prevMonth)}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-stone-100 px-4 text-stone-700 hover:bg-tomate-100 hover:text-tomate-700 hover:no-underline"
          >
            <i className="ph ph-arrow-left text-base" aria-hidden="true" />
            anterior
          </Link>
          <Link
            href={`/presupuesto?month=${monthParamOf(nextMonth)}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-stone-100 px-4 text-stone-700 hover:bg-tomate-100 hover:text-tomate-700 hover:no-underline"
          >
            siguiente
            <i className="ph ph-arrow-right text-base" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="space-y-6">
        <SavingsCelebration month={visibleMonth} spent={totalSpent} deliveryBaseline={deliveryBaseline} />

        {!plan && (
          <section className="rounded-lg border border-mostaza-300 bg-mostaza-100 p-4 text-sm font-bold text-mostaza-900">
            Todavía no configuraste un presupuesto para este mes. {" "}
            <Link href={`/surtido?month=${monthParamOf(monthStart)}`} className="underline underline-offset-4">
              Configurarlo en Surtido
            </Link>
            .
          </section>
        )}

        {budget > 0 && <BudgetBar spent={totalSpent} budget={budget} deliveryBaseline={deliveryBaseline} />}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-stone-900">Gasto por categoría</h2>
            {spendByCategory.size === 0 && <p className="mt-2 text-sm font-medium text-stone-500">Sin compras registradas este mes.</p>}
            <ul className="mt-3 space-y-2">
              {Array.from(spendByCategory.entries()).map(([category, amount]) => (
                <li key={category} className="flex items-center justify-between gap-3 rounded-md bg-stone-100 px-4 py-3 text-sm">
                  <span className="font-bold text-stone-700">{categoryLabels[category as FoodCategory] ?? category}</span>
                  <span className="money font-extrabold text-stone-900">{formatMoney(amount)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-stone-900">Compras del mes</h2>
            {purchases.length === 0 && <p className="mt-2 text-sm font-medium text-stone-500">Sin compras registradas este mes.</p>}
            <ul className="mt-3 divide-y divide-stone-200 text-sm">
              {purchases.map((p) => (
                <li key={p.id} className="flex justify-between gap-4 py-3">
                  <div>
                    <span className="font-bold text-stone-900">{new Date(p.purchaseDate).toLocaleDateString("es-UY")}</span>
                    {p.store && <span className="text-stone-500"> · {p.store}</span>}
                  </div>
                  <span className="money font-extrabold text-stone-900">{formatMoney(p.totalCost)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
