import Link from "next/link";
import { notFound } from "next/navigation";
import { getShoppingList } from "../../../../../lib/services/shoppingList";
import { listIngredients, toIngredientOptions } from "../../../../../lib/services/ingredients";
import SuperModeChecklist, { type SuperModeItemRow } from "../../../../components/SuperModeChecklist";

export default async function ModoSuperPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [list, ingredientsCatalog] = await Promise.all([getShoppingList(id), listIngredients()]);
  if (!list) notFound();

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  const rows: SuperModeItemRow[] = list.items
    .filter((item) => !item.purchased)
    .map((item) => ({
      id: item.id,
      ingredientId: item.ingredientId,
      ingredientName: item.ingredient.name,
      category: item.ingredient.category,
      unit: item.ingredient.defaultUnit,
      neededQuantity: Number(item.neededQuantity),
      estimatedUnitCost: item.estimatedUnitCost ? Number(item.estimatedUnitCost) : null,
      dueNow: item.buyAfter <= today,
    }));

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <Link
          href={`/compras/${list.id}`}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-stone-500 hover:text-tomate-700 hover:no-underline"
        >
          <i className="ph ph-arrow-left text-base" aria-hidden="true" />
          volver a la lista
        </Link>
        <span className="rounded-pill bg-tomate-100 px-3 py-1.5 text-xs font-extrabold text-tomate-700">
          🛒 Modo Súper
        </span>
      </div>

      <h1 className="mb-1 font-display text-[32px] font-semibold leading-tight text-ink">Vamos de compras</h1>
      <p className="mb-6 text-sm font-medium text-stone-600">
        Tocá cada item cuando lo agarrés. Al final ajustás lo que pagaste y listo.
      </p>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-stone-200 bg-surface p-6 text-sm font-bold text-stone-600">
          Esta lista ya está completa, no queda nada pendiente de comprar.
        </p>
      ) : (
        <SuperModeChecklist shoppingListId={list.id} items={rows} ingredientsCatalog={toIngredientOptions(ingredientsCatalog)} />
      )}
    </main>
  );
}
