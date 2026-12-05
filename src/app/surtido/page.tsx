import type { PlanCadence } from "@prisma/client";
import Link from "next/link";
import {
  cadenceDayLabels,
  cadenceLabels,
  formatMoney,
  formatQuantity,
  formatPurchaseUnits,
  monthLabel,
  planStatusLabels,
  prepTypeLabels,
  purchaseTimingLabels,
  shoppingListStatusLabels,
  startOfMonth,
} from "../../../lib/format";
import { getOrCreatePlanForMonth, getPlanForMonth } from "../../../lib/services/monthlyPlan";
import { listRecipes, totalCost } from "../../../lib/services/recipes";
import { listIngredients, listStapleItems, toIngredientOptions } from "../../../lib/services/ingredients";
import Canasto from "../../components/design/Canasto";
import ManualRecipeSearch from "../../components/ManualRecipeSearch";
import StapleItemsManager from "../../components/StapleItemsManager";
import {
  addPlannedRecipe,
  generateShoppingListAction,
  generateSmartPlanAction,
  removePlannedRecipe,
} from "./actions";

function parseMonthParam(month?: string): Date {
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [year, monthNumber] = month.split("-").map(Number);
    return new Date(year, monthNumber - 1, 1);
  }
  return startOfMonth(new Date());
}

function monthParamOf(date: Date) {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

type LoadedPlan = NonNullable<Awaited<ReturnType<typeof getPlanForMonth>>>;
type LoadedItem = LoadedPlan["shoppingLists"][number]["items"][number];

const cadenceOptions: { value: PlanCadence; icon: string; description: string }[] = [
  { value: "WEEKLY", icon: "ph-calendar-blank", description: "Pocas compras, todo bien fresco." },
  { value: "BIWEEKLY", icon: "ph-calendar-dots", description: "Base amplia y una reposición." },
  { value: "MONTHLY", icon: "ph-calendar-check", description: "Despensa completa y frescos por etapas." },
];

function PurchaseGroup({
  title,
  description,
  items,
  tone,
  icon,
}: {
  title: string;
  description: string;
  items: LoadedItem[];
  tone: "green" | "yellow" | "red";
  icon: string;
}) {
  const toneClasses = {
    green: "border-albahaca-200 bg-albahaca-100 text-albahaca-800",
    yellow: "border-mostaza-300 bg-mostaza-100 text-mostaza-900",
    red: "border-tomate-200 bg-tomate-100 text-tomate-800",
  }[tone];

  return (
    <section className="overflow-hidden rounded-lg border border-stone-200 bg-surface shadow-sm">
      <div className={"flex gap-3 border-b p-4 " + toneClasses}>
        <i className={"ph " + icon + " mt-0.5 text-xl"} aria-hidden="true" />
        <div>
          <h3 className="font-display text-lg font-semibold">{title}</h3>
          <p className="text-xs font-bold opacity-80">{description}</p>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="p-4 text-sm font-medium text-stone-500">No hace falta comprar nada en este bloque.</p>
      ) : (
        <ul className="divide-y divide-stone-200">
          {items.map((item) => (
            <li key={item.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-stone-900">{item.ingredient.name}</span>
                  <span className="money rounded-pill bg-stone-100 px-2.5 py-1 text-xs font-extrabold text-stone-700">
                    {formatQuantity(item.neededQuantity, item.ingredient.defaultUnit)}
                  </span>
                  {!item.ingredient.soldByWeight && item.ingredient.purchaseUnitQuantity && (
                    <span className="rounded-pill bg-albahaca-100 px-2.5 py-1 text-xs font-extrabold text-albahaca-800">
                      {formatPurchaseUnits(
                        item.neededQuantity,
                        item.ingredient.purchaseUnitQuantity,
                        item.ingredient.soldByWeight
                      )}
                    </span>
                  )}
                  {item.purchaseTiming === "REFRESH_LATER" && (
                    <span className="rounded-pill bg-tomate-100 px-2.5 py-1 text-xs font-extrabold text-tomate-700">
                      {new Date(item.buyAfter).toLocaleDateString("es-UY", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  )}
                </div>
                {item.reason && <p className="mt-1 text-xs font-medium leading-relaxed text-stone-500">{item.reason}</p>}
                {item.ingredient.priceSourceUrl && (
                  <a
                    href={item.ingredient.priceSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-tomate-700"
                    title={item.ingredient.priceSourceProduct ?? "Referencia de precio"}
                  >
                    <i className="ph ph-arrow-square-out" aria-hidden="true" />
                    Géant · {item.ingredient.pricePackageLabel ?? "ver precio"}
                  </a>
                )}
              </div>
              <span className="money whitespace-nowrap text-sm font-extrabold text-stone-900">
                {formatMoney(Number(item.neededQuantity) * Number(item.estimatedUnitCost ?? 0))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function SurtidoPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; list?: string }>;
}) {
  const params = await searchParams;
  const monthStart = parseMonthParam(params.month);
  const prevMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1);
  const nextMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
  const monthParam = monthParamOf(monthStart);

  await getOrCreatePlanForMonth(monthStart);
  const [plan, allRecipes, ingredients, staples] = await Promise.all([
    getPlanForMonth(monthStart),
    listRecipes(),
    listIngredients(),
    listStapleItems(),
  ]);
  if (!plan) return null;

  const plannedByRecipeId = new Map(plan.plannedRecipes.map((planned) => [planned.recipeId, planned]));
  const selectedList =
    plan.shoppingLists.find((list) => list.id === params.list) ??
    plan.shoppingLists.find((list) => list.isSmart) ??
    null;
  const estimatedRecipesCost = plan.plannedRecipes.reduce(
    (sum, planned) => sum + totalCost(planned.recipe) * planned.plannedBatches,
    0
  );
  const plannedPortions = plan.plannedRecipes.reduce(
    (sum, planned) => sum + planned.recipe.servings * planned.plannedBatches,
    0
  );
  const estimatedListCost = selectedList
    ? selectedList.items.reduce(
        (sum, item) => sum + Number(item.neededQuantity) * Number(item.estimatedUnitCost ?? 0),
        0
      )
    : 0;
  const budget = Number(plan.budgetAmount);
  const budgetUsage = budget > 0 ? Math.min((estimatedListCost / budget) * 100, 999) : 0;
  const stockUpItems = selectedList?.items.filter((item) => item.purchaseTiming === "STOCK_UP") ?? [];
  const freshNowItems = selectedList?.items.filter((item) => item.purchaseTiming === "FRESH_NOW") ?? [];
  const refreshItems = selectedList?.items.filter((item) => item.purchaseTiming === "REFRESH_LATER") ?? [];
  const targetPortions = selectedList?.targetPortions ?? plannedPortions;
  const priceCheckedAt = selectedList?.items.find((item) => item.ingredient.priceCheckedAt)?.ingredient.priceCheckedAt;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="micro-label mb-2 text-tomate-600">Surtido inteligente</p>
          <h1 className="font-display text-[40px] font-semibold leading-tight capitalize text-ink">
            {monthLabel(monthStart)}
          </h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-stone-600">
            Marcá cuánto querés gastar. Surtido arma comidas, compra presentaciones reales y separa lo durable de lo fresco.
          </p>
        </div>
        <div className="flex gap-2 text-sm font-bold">
          <Link
            href={"/surtido?month=" + monthParamOf(prevMonth)}
            className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-stone-100 px-4 text-stone-700 hover:bg-tomate-100 hover:text-tomate-700 hover:no-underline"
          >
            <i className="ph ph-arrow-left text-base" aria-hidden="true" />
            anterior
          </Link>
          <Link
            href={"/surtido?month=" + monthParamOf(nextMonth)}
            className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-stone-100 px-4 text-stone-700 hover:bg-tomate-100 hover:text-tomate-700 hover:no-underline"
          >
            siguiente
            <i className="ph ph-arrow-right text-base" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <form
        action={generateSmartPlanAction.bind(null, plan.id, monthParam)}
        className="mb-6 overflow-hidden rounded-lg border border-stone-200 bg-surface shadow-md"
      >
        <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.55fr)]">
          <div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="micro-label text-tomate-600">1. Elegí el alcance</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-stone-900">¿Para cuánto tiempo compramos?</h2>
              </div>
              <span className="rounded-pill bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
                {planStatusLabels[plan.status]}
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {cadenceOptions.map((option) => (
                <label key={option.value} className="cursor-pointer">
                  <input
                    className="peer sr-only"
                    type="radio"
                    name="cadence"
                    value={option.value}
                    defaultChecked={plan.cadence === option.value}
                  />
                  <span className="flex h-full min-h-[112px] flex-col rounded-md border border-stone-200 bg-stone-50 p-4 transition peer-checked:border-tomate-400 peer-checked:bg-tomate-100 peer-checked:shadow-sm">
                    <span className="flex items-center gap-2 font-display text-lg font-semibold text-stone-900">
                      <i className={"ph " + option.icon + " text-tomate-600"} aria-hidden="true" />
                      {cadenceLabels[option.value]}
                    </span>
                    <span className="mt-1 text-xs font-extrabold text-tomate-700">{cadenceDayLabels[option.value]}</span>
                    <span className="mt-2 text-xs font-medium leading-relaxed text-stone-500">{option.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="micro-label text-tomate-600">2. Marcá los límites</p>
            <div className="mt-3 grid gap-3">
              <label>
                <span className="mb-1 block text-xs font-bold text-stone-500">Presupuesto total</span>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-extrabold text-stone-500">$</span>
                  <input
                    type="number"
                    name="budgetAmount"
                    min={100}
                    step="100"
                    required
                    defaultValue={budget || 12000}
                    className="money h-12 w-full rounded-sm border border-stone-300 bg-surface pl-8 pr-3 text-base font-extrabold shadow-sm"
                  />
                </div>
              </label>
              <label>
                <span className="mb-1 block text-xs font-bold text-stone-500">Personas</span>
                <input
                  type="number"
                  name="householdSize"
                  min={1}
                  max={8}
                  step={1}
                  defaultValue={plan.householdSize}
                  className="money h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-base font-extrabold shadow-sm"
                />
              </label>
              <label>
                <span className="mb-1 block text-xs font-bold text-stone-500">Referencia de delivery, opcional</span>
                <input
                  type="number"
                  name="deliveryBaselineEstimate"
                  min={0}
                  step="100"
                  defaultValue={plan.deliveryBaselineEstimate ? Number(plan.deliveryBaselineEstimate) : ""}
                  className="money h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
                />
              </label>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-stone-200 bg-stone-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-bold text-stone-500">
            Calcula desayuno, almuerzo y cena por persona por día, y completa el presupuesto con una reserva durable y versátil.
          </p>
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-tomate-500 px-5 text-sm font-extrabold text-white shadow-sm hover:bg-tomate-600"
          >
            <i className="ph-bold ph-sparkle text-lg" aria-hidden="true" />
            Armar mi surtido
          </button>
        </div>
      </form>

      {selectedList ? (
        <div className="space-y-6">
          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="micro-label text-albahaca-700">Propuesta lista</p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                  Tu surtido {cadenceLabels[plan.cadence].toLowerCase()}
                </h2>
                <p className="mt-2 text-sm font-medium text-stone-600">
                  {shoppingListStatusLabels[selectedList.status]} · generada el{" "}
                  {new Date(selectedList.createdAt).toLocaleDateString("es-UY")}
                </p>
                {priceCheckedAt && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-bold text-stone-500">
                    <i className="ph ph-storefront text-tomate-600" aria-hidden="true" />
                    Precios regulares de Géant Parque Roosevelt · consultados el{" "}
                    {new Date(priceCheckedAt).toLocaleDateString("es-UY")}
                  </p>
                )}
              </div>
              <Link
                href={"/compras/" + selectedList.id}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-pill bg-tomate-500 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-tomate-600 hover:no-underline"
              >
                <i className="ph ph-list-checks text-base" aria-hidden="true" />
                Abrir lista de compras
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-stone-200 bg-stone-200 lg:grid-cols-4">
              <div className="bg-surface p-4">
                <p className="micro-label text-stone-400">Estimado</p>
                <p className="money mt-1 text-xl font-extrabold text-stone-900">{formatMoney(estimatedListCost)}</p>
                {budget > 0 && (
                  <p className="text-xs font-bold text-stone-500">{budgetUsage.toFixed(1)}% utilizado</p>
                )}
              </div>
              <div className="bg-surface p-4">
                <p className="micro-label text-stone-400">Presupuesto</p>
                <p className="money mt-1 text-xl font-extrabold text-stone-900">{formatMoney(budget)}</p>
              </div>
              <div className="bg-surface p-4">
                <p className="micro-label text-stone-400">Cobertura</p>
                <p className="money mt-1 text-xl font-extrabold text-stone-900">
                  {plannedPortions}/{typeof targetPortions === "number" ? targetPortions : plannedPortions}
                </p>
                <p className="text-xs font-bold text-stone-500">porciones</p>
              </div>
              <div className="bg-surface p-4">
                <p className="micro-label text-stone-400">Variedad</p>
                <p className="money mt-1 text-xl font-extrabold text-stone-900">{plan.plannedRecipes.length}</p>
                <p className="text-xs font-bold text-stone-500">recetas</p>
              </div>
            </div>

            {budget > 0 && estimatedListCost > budget ? (
              <p className="mt-4 rounded-md bg-guindilla-100 px-4 py-3 text-sm font-bold text-guindilla-800">
                El redondeo a unidades de compra lleva el estimado {formatMoney(estimatedListCost - budget)} sobre el presupuesto.
              </p>
            ) : (
              <p className="mt-4 rounded-md bg-albahaca-100 px-4 py-3 text-sm font-bold text-albahaca-800">
                Usamos aproximadamente {budgetUsage.toFixed(1)}% del presupuesto. Quedan{" "}
                {formatMoney(Math.max(budget - estimatedListCost, 0))} para variaciones de precio.
              </p>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-3">
            <PurchaseGroup
              title={purchaseTimingLabels.STOCK_UP}
              description="Despensa, freezer y productos que aguantan todo el período."
              items={stockUpItems}
              tone="green"
              icon="ph-package"
            />
            <PurchaseGroup
              title={purchaseTimingLabels.FRESH_NOW}
              description="Lo que conviene traer en la primera compra."
              items={freshNowItems}
              tone="yellow"
              icon="ph-leaf"
            />
            <PurchaseGroup
              title={purchaseTimingLabels.REFRESH_LATER}
              description="Compras chicas agendadas para evitar desperdicio."
              items={refreshItems}
              tone="red"
              icon="ph-calendar-plus"
            />
          </div>

          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="micro-label text-tomate-600">Menú sugerido</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-stone-900">Recetas que sostienen la compra</h2>
              </div>
              <span className="money rounded-pill bg-stone-100 px-3 py-1.5 text-xs font-extrabold text-stone-600">
                {formatMoney(estimatedRecipesCost)} de ingredientes consumidos
              </span>
            </div>
            {plan.plannedRecipes.length === 0 ? (
              <div className="mt-5 flex flex-col gap-5 rounded-md bg-stone-100 p-5 sm:flex-row sm:items-center">
                <Canasto variant="encouraging" size="sm" />
                <p className="text-sm font-bold text-stone-600">
                  El presupuesto no alcanzó para cubrir una tanda. Probá aumentarlo para obtener una propuesta.
                </p>
              </div>
            ) : (
              <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
                {plan.plannedRecipes.map((planned) => (
                  <li key={planned.id} className="flex items-center justify-between gap-4 border-b border-stone-200 py-3">
                    <div className="min-w-0">
                      <Link
                        href={"/recetas/" + planned.recipeId}
                        className="font-display text-lg font-semibold leading-tight text-stone-900"
                      >
                        {planned.recipe.emoji ? <span aria-hidden="true">{planned.recipe.emoji} </span> : null}
                        {planned.recipe.name}
                      </Link>
                      <p className="text-xs font-bold text-stone-500">
                        {planned.plannedBatches} tanda{planned.plannedBatches === 1 ? "" : "s"} ·{" "}
                        {planned.recipe.servings * planned.plannedBatches} porciones ·{" "}
                        {prepTypeLabels[planned.recipe.prepType]}
                      </p>
                    </div>
                    <form action={removePlannedRecipe.bind(null, plan.id, planned.recipeId)}>
                      <button
                        type="submit"
                        className="flex h-10 w-10 items-center justify-center rounded-pill text-stone-400 hover:bg-guindilla-100 hover:text-guindilla-700"
                        aria-label={"Quitar " + planned.recipe.name}
                      >
                        <i className="ph ph-trash text-base" aria-hidden="true" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <section className="flex flex-col gap-5 rounded-lg border border-stone-200 bg-surface p-8 shadow-sm sm:flex-row sm:items-center">
          <Canasto variant="happy" size="md" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900">Hay catálogo, falta tu número</h2>
            <p className="mt-2 max-w-xl text-sm font-medium text-stone-600">
              Elegí período, presupuesto y personas. La primera propuesta aparece acá con compras y recetas.
            </p>
          </div>
        </section>
      )}

      <details className="mt-6 rounded-lg border border-stone-200 bg-surface shadow-sm">
        <summary className="cursor-pointer list-none px-5 py-4 font-display text-lg font-semibold text-stone-900">
          <span className="inline-flex items-center gap-2">
            <i className="ph ph-basket text-tomate-600" aria-hidden="true" />
            Básicos de despensa
          </span>
        </summary>
        <div className="border-t border-stone-200 p-5">
          <p className="mb-4 text-sm font-medium text-stone-600">
            Café, yerba, papel higiénico y demás cosas que comprás todos los meses aunque no sean ingrediente de
            ninguna receta. Se suman siempre a la lista de compras.
          </p>
          <StapleItemsManager
            ingredients={toIngredientOptions(ingredients)}
            staples={staples.map((s) => ({
              ingredientId: s.id,
              name: s.name,
              defaultUnit: s.defaultUnit,
              quantity: Number(s.stapleQuantity ?? 0),
            }))}
          />
        </div>
      </details>

      <details className="mt-6 rounded-lg border border-stone-200 bg-surface shadow-sm">
        <summary className="cursor-pointer list-none px-5 py-4 font-display text-lg font-semibold text-stone-900">
          <span className="inline-flex items-center gap-2">
            <i className="ph ph-sliders-horizontal text-tomate-600" aria-hidden="true" />
            Ajustar recetas manualmente
          </span>
        </summary>
        <div className="border-t border-stone-200 p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-stone-600">
              Podés cambiar tandas o sumar una receta puntual y regenerar la lista con las mismas reglas de conservación.
            </p>
            {plan.plannedRecipes.length > 0 && (
              <form action={generateShoppingListAction.bind(null, plan.id)}>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-stone-900 px-4 text-sm font-extrabold text-white hover:bg-stone-700"
                >
                  <i className="ph ph-shopping-cart-simple text-base" aria-hidden="true" />
                  Regenerar lista manual
                </button>
              </form>
            )}
          </div>

          <p className="micro-label mb-2 text-tomate-600">Planificadas ({plan.plannedRecipes.length})</p>
          {plan.plannedRecipes.length === 0 ? (
            <p className="mb-5 text-sm font-medium text-stone-400">Todavía no hay ninguna receta en el plan.</p>
          ) : (
            <ul className="mb-5 grid gap-x-6 md:grid-cols-2 xl:grid-cols-3">
              {plan.plannedRecipes.map((planned) => (
                <li key={planned.id} className="border-b border-stone-200 py-3">
                  <p className="font-display text-base font-semibold leading-tight text-stone-900">
                    {planned.recipe.emoji ? <span aria-hidden="true">{planned.recipe.emoji} </span> : null}
                    {planned.recipe.name}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <form action={addPlannedRecipe.bind(null, plan.id, planned.recipeId)} className="flex items-center gap-2">
                      <input
                        type="number"
                        name="batches"
                        min={0}
                        max={12}
                        defaultValue={planned.plannedBatches}
                        className="money h-10 w-20 rounded-sm border border-stone-300 bg-surface px-2 text-sm font-semibold shadow-sm"
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-10 items-center rounded-pill bg-tomate-100 px-3 text-xs font-extrabold text-tomate-700 hover:bg-tomate-200"
                      >
                        actualizar
                      </button>
                    </form>
                    <form action={removePlannedRecipe.bind(null, plan.id, planned.recipeId)}>
                      <button
                        type="submit"
                        className="flex h-10 w-10 items-center justify-center rounded-pill text-stone-400 hover:bg-guindilla-100 hover:text-guindilla-700"
                        aria-label={"Quitar " + planned.recipe.name}
                      >
                        <i className="ph ph-trash text-base" aria-hidden="true" />
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="micro-label mb-2 text-tomate-600">Sumar otra receta</p>
          <ManualRecipeSearch
            planId={plan.id}
            recipes={allRecipes
              .filter((r) => !plannedByRecipeId.has(r.id))
              .map((r) => ({ id: r.id, name: r.name, emoji: r.emoji }))}
          />
        </div>
      </details>
    </main>
  );
}