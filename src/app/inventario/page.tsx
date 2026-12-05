import Link from "next/link";
import { listInventory } from "../../../lib/services/inventory";
import { listIngredients, toIngredientOptions } from "../../../lib/services/ingredients";
import {
  categoryLabels,
  formatDate,
  formatMoney,
  storageLabels,
  storageZoneEmoji,
  unitLabels,
  daysUntil,
} from "../../../lib/format";
import type { FoodCategory, StorageLocation } from "@prisma/client";
import Canasto from "../../components/design/Canasto";
import InventoryForm from "../../components/InventoryForm";
import InventoryRowActions from "../../components/InventoryRowActions";
import ExpirationBadge from "../../components/ExpirationBadge";

const categoryOptions = Object.keys(categoryLabels) as FoodCategory[];

const ZONE_ORDER: StorageLocation[] = ["FRIDGE", "FREEZER", "PANTRY_SHELF", "OTHER"];
const ZONE_HINT: Record<StorageLocation, string> = {
  FRIDGE: "Fresco de todos los días",
  FREEZER: "Lo que espera congelado",
  PANTRY_SHELF: "Seco, enlatado y durable",
  OTHER: "Todo lo demás",
};

function buildHref(category?: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  const qs = params.toString();
  return qs ? `/inventario?${qs}` : "/inventario";
}

function TabLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center rounded-pill px-4 text-xs font-extrabold hover:no-underline ${
        active ? "bg-tomate-500 text-white shadow-sm" : "bg-stone-100 text-stone-700 hover:bg-tomate-100 hover:text-tomate-700"
      }`}
    >
      {label}
    </Link>
  );
}

export default async function InventarioPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const category = params.category as FoodCategory | undefined;

  const [items, ingredients] = await Promise.all([
    listInventory({ category }),
    listIngredients(),
  ]);

  const byZone = new Map<StorageLocation, typeof items>();
  for (const item of items) {
    const bucket = byZone.get(item.storageLocation) ?? [];
    bucket.push(item);
    byZone.set(item.storageLocation, bucket);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <p className="micro-label mb-2 text-tomate-600">Inventario</p>
        <h1 className="font-display text-[40px] font-semibold leading-tight text-ink">Lo que hay para salvar</h1>
        <p className="mt-2 text-base font-medium text-stone-600">
          Heladera, freezer y despensa, cada uno con lo suyo y los vencimientos a la vista.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <TabLink href={buildHref(undefined)} active={!category} label="Todas las categorías" />
            {categoryOptions.map((c) => (
              <TabLink key={c} href={buildHref(c)} active={category === c} label={categoryLabels[c]} />
            ))}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {ZONE_ORDER.map((location) => {
              const zoneItems = byZone.get(location) ?? [];
              return (
                <details
                  key={location}
                  id={`zone-${location}`}
                  open
                  className="group overflow-hidden rounded-lg border border-stone-200 bg-surface shadow-sm"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3 border-b border-stone-200 bg-stone-100 px-4 py-3">
                    <span className="text-3xl" aria-hidden="true">
                      {storageZoneEmoji[location]}
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold leading-tight text-stone-900">
                        {storageLabels[location]}
                      </h2>
                      <p className="text-xs font-bold text-stone-500">{ZONE_HINT[location]}</p>
                    </div>
                    <span className="rounded-pill bg-surface px-2.5 py-1 text-xs font-extrabold text-stone-600 shadow-sm">
                      {zoneItems.length}
                    </span>
                    <i
                      className="ph ph-caret-down ml-auto text-lg text-stone-400 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>

                  {zoneItems.length === 0 ? (
                    <p className="p-5 text-sm font-medium text-stone-400">Vacío por ahora.</p>
                  ) : (
                    <ul className="divide-y divide-stone-200">
                      {zoneItems.map((item) => (
                        <li key={item.id} className="flex items-start justify-between gap-3 px-4 py-3">
                          <div className="min-w-0">
                            <p className="font-bold leading-tight text-stone-900">
                              {item.ingredient?.name ?? item.sourceRecipe?.name ?? "Item"}
                            </p>
                            <p className="money mt-0.5 text-xs font-bold text-stone-500">
                              {Number(item.quantity).toLocaleString("es-UY", { maximumFractionDigits: 2 })}{" "}
                              {item.kind === "PREPARED_BATCH"
                                ? "porciones"
                                : item.ingredient
                                  ? unitLabels[item.ingredient.defaultUnit]
                                  : ""}
                              {item.cost ? ` · ${formatMoney(item.cost)}` : ""}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <ExpirationBadge days={daysUntil(item.expirationDate)} />
                              {item.expirationDate && (
                                <span className="text-[11px] font-bold text-stone-400">{formatDate(item.expirationDate)}</span>
                              )}
                              {item.kind === "PREPARED_BATCH" && (
                                <span className="rounded-pill bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-500">
                                  lote preparado
                                </span>
                              )}
                            </div>
                          </div>
                          <InventoryRowActions
                            id={item.id}
                            quantity={Number(item.quantity)}
                            unit={item.ingredient?.defaultUnit ?? null}
                            storageLocation={item.storageLocation}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </details>
              );
            })}
          </div>

          {items.length === 0 && (
            <section className="flex flex-col gap-5 rounded-lg border border-stone-200 bg-surface p-8 shadow-sm sm:flex-row sm:items-center">
              <Canasto variant="encouraging" size="md" />
              <div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">No hay nada acá todavía</h2>
                <p className="mt-2 text-sm font-medium text-stone-600">Cargá un lote y el vencimiento empieza a trabajar a tu favor.</p>
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-md">
            <h2 className="font-display text-xl font-semibold text-stone-900">Agregar lote</h2>
            <p className="mt-1 text-sm font-medium text-stone-600">Lo mínimo para que Surtido sepa qué recomendar y qué rescatar.</p>
            <div className="mt-5">
              <InventoryForm ingredients={toIngredientOptions(ingredients)} />
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
