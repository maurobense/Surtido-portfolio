import Link from "next/link";
import { notFound } from "next/navigation";
import {
  cadenceLabels,
  formatMoney,
  purchaseTimingLabels,
  shoppingListStatusLabels,
} from "../../../../lib/format";
import { listIngredients, toIngredientOptions } from "../../../../lib/services/ingredients";
import { getShoppingList } from "../../../../lib/services/shoppingList";
import PurchaseForm from "../../../components/PurchaseForm";
import { markListDone } from "../actions";

export default async function CompraDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [list, ingredientsCatalog] = await Promise.all([getShoppingList(id), listIngredients()]);
  if (!list) notFound();

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const rows = list.items.map((item) => ({
    id: item.id,
    ingredientId: item.ingredientId,
    ingredientName: item.ingredient.name,
    unit: item.ingredient.defaultUnit,
    neededQuantity: Number(item.neededQuantity),
    estimatedUnitCost: item.estimatedUnitCost ? Number(item.estimatedUnitCost) : null,
    purchaseTiming: item.purchaseTiming,
    buyAfter: item.buyAfter.toISOString(),
    reason: item.reason,
    priceSourceUrl: item.ingredient.priceSourceUrl,
    priceSourceProduct: item.ingredient.priceSourceProduct,
    pricePackageLabel: item.ingredient.pricePackageLabel,
    purchaseUnitQuantity: item.ingredient.purchaseUnitQuantity
      ? Number(item.ingredient.purchaseUnitQuantity)
      : null,
    soldByWeight: item.ingredient.soldByWeight,
    dueNow: item.buyAfter <= today,
    purchased: item.purchased,
  }));

  const totalSpent = list.purchases.reduce((sum, purchase) => sum + Number(purchase.totalCost), 0);
  const estimatedCost = list.items.reduce(
    (sum, item) => sum + Number(item.neededQuantity) * Number(item.estimatedUnitCost ?? 0),
    0
  );
  const dueNowCount = rows.filter((row) => row.dueNow && !row.purchased).length;
  const futureCount = rows.filter((row) => !row.dueNow && !row.purchased).length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="micro-label mb-2 text-tomate-600">Compras</p>
          <h1 className="font-display text-[40px] font-semibold leading-tight text-ink">Lista de compras</h1>
          <p className="mt-2 text-base font-medium text-stone-600">
            {shoppingListStatusLabels[list.status]}
            {list.monthlyPlan ? " · surtido " + cadenceLabels[list.monthlyPlan.cadence].toLowerCase() : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {list.status !== "DONE" && (
            <Link
              href={`/compras/${list.id}/super`}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-tomate-500 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-tomate-600 hover:no-underline"
            >
              <i className="ph-bold ph-shopping-cart-simple text-base" aria-hidden="true" />
              Modo Súper 🛒
            </Link>
          )}
          {list.status !== "DONE" && (
            <form action={markListDone.bind(null, list.id)}>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-stone-100 px-4 text-sm font-bold text-stone-700 hover:bg-tomate-100 hover:text-tomate-700"
              >
                <i className="ph ph-checks text-base" aria-hidden="true" />
                Marcar completa
              </button>
            </form>
          )}
        </div>
      </header>

      <section className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200 shadow-sm md:grid-cols-4">
        <div className="bg-surface p-4">
          <p className="micro-label text-stone-400">Estimado total</p>
          <p className="money mt-1 text-xl font-extrabold text-stone-900">{formatMoney(estimatedCost)}</p>
        </div>
        <div className="bg-surface p-4">
          <p className="micro-label text-stone-400">Para comprar ahora</p>
          <p className="money mt-1 text-xl font-extrabold text-stone-900">{dueNowCount}</p>
          <p className="text-xs font-bold text-stone-500">items pendientes</p>
        </div>
        <div className="bg-surface p-4">
          <p className="micro-label text-stone-400">Reposiciones</p>
          <p className="money mt-1 text-xl font-extrabold text-stone-900">{futureCount}</p>
          <p className="text-xs font-bold text-stone-500">items futuros</p>
        </div>
        <div className="bg-surface p-4">
          <p className="micro-label text-stone-400">Cobertura objetivo</p>
          <p className="money mt-1 text-xl font-extrabold text-stone-900">{list.targetPortions ?? "-"}</p>
          <p className="text-xs font-bold text-stone-500">porciones</p>
        </div>
      </section>

      <div className="space-y-6">
        {list.purchases.length > 0 && (
          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-stone-900">Compras ya registradas</h2>
            <ul className="mt-3 divide-y divide-stone-200 text-sm">
              {list.purchases.map((purchase) => (
                <li key={purchase.id} className="flex justify-between gap-4 py-2">
                  <span className="font-bold text-stone-600">
                    {new Date(purchase.purchaseDate).toLocaleDateString("es-UY")}
                  </span>
                  <span className="money font-extrabold text-stone-900">{formatMoney(purchase.totalCost)}</span>
                </li>
              ))}
            </ul>
            <p className="money mt-3 text-sm font-bold text-stone-600">
              Total gastado en esta lista: <span className="text-stone-900">{formatMoney(totalSpent)}</span>
            </p>
          </section>
        )}

        <div className="flex flex-wrap gap-2">
          {(["STOCK_UP", "FRESH_NOW", "REFRESH_LATER"] as const).map((timing) => {
            const count = rows.filter((row) => row.purchaseTiming === timing).length;
            return (
              <span key={timing} className="rounded-pill bg-stone-100 px-3 py-2 text-xs font-extrabold text-stone-600">
                {purchaseTimingLabels[timing]} · {count}
              </span>
            );
          })}
        </div>

        <PurchaseForm
          shoppingListId={list.id}
          items={rows}
          ingredientsCatalog={toIngredientOptions(ingredientsCatalog)}
        />
      </div>
    </main>
  );
}