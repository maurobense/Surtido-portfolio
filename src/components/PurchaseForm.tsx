"use client";

import type { FormEvent } from "react";
import { useState, useTransition } from "react";
import { submitPurchase } from "../app/compras/actions";
import IngredientPicker, { type IngredientOption, type IngredientPickerValue } from "./IngredientPicker";
import { formatPurchaseUnits, purchaseTimingLabels, unitLabels } from "../../lib/format";

export interface ShoppingListItemRow {
  id: string;
  ingredientId: string;
  ingredientName: string;
  unit: keyof typeof unitLabels;
  neededQuantity: number;
  estimatedUnitCost: number | null;
  purchaseTiming: keyof typeof purchaseTimingLabels;
  buyAfter: string;
  reason: string | null;
  priceSourceUrl: string | null;
  priceSourceProduct: string | null;
  pricePackageLabel: string | null;
  purchaseUnitQuantity: number | null;
  soldByWeight: boolean;
  dueNow: boolean;
  purchased: boolean;
}

interface ExtraRow {
  key: number;
  ingredient: IngredientPickerValue;
  quantity: string;
  cost: string;
}

let extraKeySeq = 0;

function emptyIngredient(): IngredientPickerValue {
  return { ingredientId: null, name: "", category: "FRESH", defaultUnit: "UNIT", typicalShelfLifeDays: null };
}

export default function PurchaseForm({
  shoppingListId,
  items,
  ingredientsCatalog,
}: {
  shoppingListId: string;
  items: ShoppingListItemRow[];
  ingredientsCatalog: IngredientOption[];
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>(
    Object.fromEntries(items.map((i) => [i.id, !i.purchased && i.dueNow]))
  );
  const [quantities, setQuantities] = useState<Record<string, string>>(
    Object.fromEntries(items.map((i) => [i.id, String(i.neededQuantity)]))
  );
  const [costs, setCosts] = useState<Record<string, string>>(
    Object.fromEntries(items.map((i) => [i.id, String(Math.round((i.estimatedUnitCost ?? 0) * i.neededQuantity * 100) / 100)]))
  );
  const [extraRows, setExtraRows] = useState<ExtraRow[]>([]);
  const [store, setStore] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function addExtraRow() {
    setExtraRows((rs) => [...rs, { key: extraKeySeq++, ingredient: emptyIngredient(), quantity: "", cost: "" }]);
  }

  function updateExtraRow(key: number, patch: Partial<ExtraRow>) {
    setExtraRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function removeExtraRow(key: number) {
    setExtraRows((rs) => rs.filter((r) => r.key !== key));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const listItems = items
      .filter((i) => checked[i.id])
      .map((i) => ({
        shoppingListItemId: i.id,
        ingredientId: i.ingredientId,
        quantity: Number(quantities[i.id] || 0),
        cost: Number(costs[i.id] || 0),
      }))
      .filter((i) => i.quantity > 0);

    const extras = extraRows
      .filter((r) => r.ingredient.name.trim() && Number(r.quantity) > 0)
      .map((r) => ({
        ingredientId: r.ingredient.ingredientId,
        newIngredient: r.ingredient.ingredientId
          ? undefined
          : {
              name: r.ingredient.name,
              category: r.ingredient.category,
              defaultUnit: r.ingredient.defaultUnit,
              typicalShelfLifeDays: r.ingredient.typicalShelfLifeDays,
            },
        quantity: Number(r.quantity),
        cost: Number(r.cost || 0),
      }));

    const allItems = [...listItems, ...extras];
    if (allItems.length === 0) {
      setError("Marcá al menos un item con cantidad para registrar la compra.");
      return;
    }

    startTransition(async () => {
      try {
        await submitPurchase({ shoppingListId, store: store || null, notes: notes || null, items: allItems });
        setDone(true);
        setExtraRows([]);
        setTimeout(() => setDone(false), 4000);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo registrar la compra.");
      }
    });
  }

  const totalCost =
    items.filter((i) => checked[i.id]).reduce((sum, i) => sum + Number(costs[i.id] || 0), 0) +
    extraRows.reduce((sum, r) => sum + Number(r.cost || 0), 0);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-stone-200 bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="bg-stone-100 text-xs font-extrabold uppercase tracking-[0.06em] text-stone-500">
              <tr>
                <th className="px-4 py-3 text-left"></th>
                <th className="px-4 py-3 text-left">Item</th>
                <th className="px-4 py-3 text-left">Cuándo</th>
                <th className="px-4 py-3 text-left">Cantidad comprada</th>
                <th className="px-4 py-3 text-left">Costo real</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {items.map((item) => (
                <tr key={item.id} className={!item.dueNow && !checked[item.id] ? "bg-stone-50" : undefined}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={!!checked[item.id]}
                      onChange={(e) => setChecked((c) => ({ ...c, [item.id]: e.target.checked }))}
                      className="h-5 w-5 accent-tomate-500"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-stone-900">{item.ingredientName}</span>
                    <span className="block text-xs font-bold text-stone-500">
                      comprá {item.neededQuantity} {unitLabels[item.unit]}
                    </span>
                    {formatPurchaseUnits(
                      item.neededQuantity,
                      item.purchaseUnitQuantity,
                      item.soldByWeight
                    ) && (
                      <span className="block text-xs font-extrabold text-albahaca-700">
                        {formatPurchaseUnits(
                          item.neededQuantity,
                          item.purchaseUnitQuantity,
                          item.soldByWeight
                        )}
                      </span>
                    )}
                    {item.reason && <span className="mt-1 block max-w-sm text-xs font-medium leading-relaxed text-stone-400">{item.reason}</span>}
                    {item.priceSourceUrl && (
                      <a
                        href={item.priceSourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-tomate-600"
                        title={item.priceSourceProduct ?? "Referencia de precio"}
                      >
                        <i className="ph ph-arrow-square-out" aria-hidden="true" />
                        Géant · {item.pricePackageLabel ?? "ver precio"}
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        "inline-flex rounded-pill px-2.5 py-1 text-xs font-extrabold " +
                        (item.purchaseTiming === "STOCK_UP"
                          ? "bg-albahaca-100 text-albahaca-700"
                          : item.purchaseTiming === "FRESH_NOW"
                            ? "bg-mostaza-100 text-mostaza-900"
                            : "bg-tomate-100 text-tomate-700")
                      }
                    >
                      {purchaseTimingLabels[item.purchaseTiming]}
                    </span>
                    <span className="mt-1 block text-xs font-bold text-stone-500">
                      {new Date(item.buyAfter).toLocaleDateString("es-UY", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                    {!item.dueNow && <span className="mt-1 block text-xs font-bold text-stone-400">Todavía no hace falta comprarlo</span>}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={quantities[item.id] ?? ""}
                      onChange={(e) => setQuantities((q) => ({ ...q, [item.id]: e.target.value }))}
                      className="money h-10 w-24 rounded-sm border border-stone-300 bg-surface px-2 text-sm font-semibold shadow-sm"
                    />{" "}
                    <span className="text-xs font-bold text-stone-400">{unitLabels[item.unit]}</span>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={costs[item.id] ?? ""}
                      onChange={(e) => setCosts((c) => ({ ...c, [item.id]: e.target.value }))}
                      className="money h-10 w-24 rounded-sm border border-stone-300 bg-surface px-2 text-sm font-semibold shadow-sm"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-stone-900">Items extra</h3>
          <button
            type="button"
            onClick={addExtraRow}
            className="inline-flex min-h-11 items-center gap-1 rounded-pill bg-tomate-100 px-3 text-xs font-extrabold text-tomate-700 hover:bg-tomate-200"
          >
            <i className="ph ph-plus text-sm" aria-hidden="true" />
            agregar item
          </button>
        </div>
        <div className="space-y-2">
          {extraRows.map((row) => (
            <div key={row.key} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_96px_112px_44px] sm:items-start">
              <div className="min-w-0">
                <IngredientPicker
                  ingredients={ingredientsCatalog}
                  value={row.ingredient}
                  onChange={(v) => updateExtraRow(row.key, { ingredient: v })}
                />
              </div>
              <input
                type="number"
                min={0}
                step="0.01"
                placeholder="Cant."
                value={row.quantity}
                onChange={(e) => updateExtraRow(row.key, { quantity: e.target.value })}
                className="money h-11 rounded-sm border border-stone-300 bg-surface px-2 text-sm font-semibold shadow-sm"
              />
              <input
                type="number"
                min={0}
                step="0.01"
                placeholder="Costo"
                value={row.cost}
                onChange={(e) => updateExtraRow(row.key, { cost: e.target.value })}
                className="money h-11 rounded-sm border border-stone-300 bg-surface px-2 text-sm font-semibold shadow-sm"
              />
              <button
                type="button"
                onClick={() => removeExtraRow(row.key)}
                className="flex h-11 w-11 items-center justify-center rounded-pill text-stone-400 hover:bg-guindilla-100 hover:text-guindilla-700"
                aria-label="Quitar item extra"
              >
                <i className="ph ph-x text-base" aria-hidden="true" />
              </button>
            </div>
          ))}
          {extraRows.length === 0 && <p className="text-xs font-bold text-stone-400">Sin items extra.</p>}
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <input
          placeholder="Dónde compraste (opcional)"
          value={store}
          onChange={(e) => setStore(e.target.value)}
          className="h-11 rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
        />
        <input
          placeholder="Notas (opcional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="h-11 rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
        />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-bold text-stone-600">
          Total de esta compra: <span className="money text-lg font-extrabold text-stone-900">{formatMoneyLocal(totalCost)}</span>
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-tomate-500 px-5 text-sm font-extrabold text-white shadow-sm hover:bg-tomate-600 disabled:opacity-60"
        >
          <i className="ph-bold ph-check-circle text-lg" aria-hidden="true" />
          {pending ? "Guardando..." : "Registrar compra"}
        </button>
      </div>

      {error && <p className="rounded-md bg-guindilla-100 px-4 py-3 text-sm font-bold text-guindilla-700">{error}</p>}
      {done && <p className="rounded-md bg-albahaca-100 px-4 py-3 text-sm font-bold text-albahaca-700">Compra registrada, se actualizó el stock y el presupuesto.</p>}
    </form>
  );
}

function formatMoneyLocal(n: number) {
  return "$" + n.toLocaleString("es-UY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}