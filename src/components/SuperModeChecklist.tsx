"use client";

import type { CSSProperties, FormEvent } from "react";
import { useEffect, useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { FoodCategory, Unit } from "@prisma/client";
import { lookupBarcode, submitPurchase } from "../app/compras/actions";
import IngredientPicker, { type IngredientOption, type IngredientPickerValue } from "./IngredientPicker";
import { formatMoney, unitLabels } from "../../lib/format";

const BarcodeScanner = dynamic(() => import("./BarcodeScanner"), { ssr: false });

export interface SuperModeItemRow {
  id: string;
  ingredientId: string;
  ingredientName: string;
  category: FoodCategory;
  unit: Unit;
  neededQuantity: number;
  estimatedUnitCost: number | null;
  dueNow: boolean;
}

interface ExtraRow {
  key: number;
  ingredient: IngredientPickerValue;
  quantity: string;
  cost: string;
  scannedBarcode?: string | null;
}

interface ScanPending {
  /** Si viene seteado, el escaneo matcheó un item pendiente de la lista: confirmar solo marca/ajusta ese item. */
  targetListItemId: string | null;
  targetListItemName: string | null;
  targetListItemUnit: Unit | null;
  ingredient: IngredientPickerValue;
  quantity: string;
  cost: string;
  scannedBarcode: string | null;
  note: string;
}

const CATEGORY_META: Record<FoodCategory, { label: string; emoji: string }> = {
  DRY_GOODS: { label: "Secos", emoji: "📦" },
  PANTRY: { label: "Almacén", emoji: "🥫" },
  FRESH: { label: "Fresco", emoji: "🥬" },
  FROZEN: { label: "Congelados", emoji: "🧊" },
};
const CATEGORY_ORDER: FoodCategory[] = ["DRY_GOODS", "PANTRY", "FRESH", "FROZEN"];

// Confetti fijo por fila: 4 destinos posibles, se usan los primeros N según el combo.
const CONFETTI_DOTS = [
  { dx: -22, dy: -26, color: "bg-tomate-400" },
  { dx: 20, dy: -30, color: "bg-mostaza-500" },
  { dx: 30, dy: -6, color: "bg-albahaca-700" },
  { dx: -30, dy: 4, color: "bg-tomate-500" },
] as const;

function tierForCombo(comboBeforeGrab: number) {
  if (comboBeforeGrab <= 1) return 2;
  if (comboBeforeGrab <= 4) return 3;
  return 4;
}

function emptyIngredient(): IngredientPickerValue {
  return { ingredientId: null, name: "", category: "FRESH", defaultUnit: "UNIT", typicalShelfLifeDays: null };
}

let extraKeySeq = 0;

function storageKey(shoppingListId: string) {
  return `surtido:modo-super:${shoppingListId}`;
}

interface PersistedState {
  grabbed: Record<string, boolean>;
  costs: Record<string, string>;
  quantities: Record<string, string>;
  extraRows: ExtraRow[];
}

function loadPersisted(shoppingListId: string): PersistedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(shoppingListId));
    if (!raw) return null;
    return JSON.parse(raw) as PersistedState;
  } catch {
    return null;
  }
}

export default function SuperModeChecklist({
  shoppingListId,
  items,
  ingredientsCatalog,
}: {
  shoppingListId: string;
  items: SuperModeItemRow[];
  ingredientsCatalog: IngredientOption[];
}) {
  const router = useRouter();
  const persisted = useMemo(() => loadPersisted(shoppingListId), [shoppingListId]);
  const [grabbed, setGrabbed] = useState<Record<string, boolean>>(() => persisted?.grabbed ?? {});
  const [confettiTier, setConfettiTier] = useState<Record<string, number>>({});
  const [justGrabbed, setJustGrabbed] = useState<Record<string, boolean>>({});
  const [combo, setCombo] = useState(0);
  const [checkpointPop, setCheckpointPop] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, string>>(
    () => persisted?.quantities ?? Object.fromEntries(items.map((i) => [i.id, String(i.neededQuantity)]))
  );
  const [costs, setCosts] = useState<Record<string, string>>(() =>
    persisted?.costs ??
    Object.fromEntries(
      items.map((i) => [i.id, String(Math.round((i.estimatedUnitCost ?? 0) * i.neededQuantity * 100) / 100)])
    )
  );
  const [extraRows, setExtraRows] = useState<ExtraRow[]>(() => {
    if (!persisted?.extraRows.length) return [];
    extraKeySeq = Math.max(extraKeySeq, ...persisted.extraRows.map((r) => r.key + 1));
    return persisted.extraRows;
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanPending, setScanPending] = useState<ScanPending | null>(null);

  useEffect(() => {
    const state: PersistedState = { grabbed, costs, quantities, extraRows };
    window.localStorage.setItem(storageKey(shoppingListId), JSON.stringify(state));
  }, [shoppingListId, grabbed, costs, quantities, extraRows]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const grouped = useMemo(() => {
    const byCategory = new Map<FoodCategory, SuperModeItemRow[]>();
    for (const item of items) {
      const bucket = byCategory.get(item.category) ?? [];
      bucket.push(item);
      byCategory.set(item.category, bucket);
    }
    return CATEGORY_ORDER.map((category) => {
      const rows = byCategory.get(category) ?? [];
      return { category, rows, allGrabbed: rows.length > 0 && rows.every((r) => grabbed[r.id]) };
    }).filter((group) => group.rows.length > 0);
  }, [items, grabbed]);

  const totalItems = items.length;
  const grabbedCount = items.filter((i) => grabbed[i.id]).length;
  const progressPct = totalItems > 0 ? Math.round((grabbedCount / totalItems) * 100) : 0;
  const estimatedTotal = items.reduce((sum, i) => sum + i.neededQuantity * (i.estimatedUnitCost ?? 0), 0);
  const realTotalSoFar = items
    .filter((i) => grabbed[i.id])
    .reduce((sum, i) => sum + Number(costs[i.id] || 0), 0);

  const checkpoints = useMemo(() => {
    return new Set([0.25, 0.5, 0.75, 1].map((f) => Math.round(totalItems * f)).filter((n) => n > 0));
  }, [totalItems]);

  function toggleGrab(id: string) {
    const wasGrabbed = !!grabbed[id];

    if (wasGrabbed) {
      // Deshacer: drena sin rebote, nunca dispara checkpoints ni confetti.
      setGrabbed((g) => ({ ...g, [id]: false }));
      setCombo((c) => Math.max(0, c - 1));
      return;
    }

    const tier = tierForCombo(combo);
    setGrabbed((g) => ({ ...g, [id]: true }));
    setConfettiTier((t) => ({ ...t, [id]: tier }));
    setCombo((c) => c + 1);

    if (!reducedMotion) {
      setJustGrabbed((j) => ({ ...j, [id]: true }));
      setTimeout(() => setJustGrabbed((j) => ({ ...j, [id]: false })), 700);
    }

    if (checkpoints.has(grabbedCount + 1) && !reducedMotion) {
      setCheckpointPop(true);
      setTimeout(() => setCheckpointPop(false), 240);
    }
  }

  function addExtraRow() {
    setExtraRows((rs) => [...rs, { key: extraKeySeq++, ingredient: emptyIngredient(), quantity: "", cost: "" }]);
  }

  function suggestedCostFor(ingredientId: string | null, quantity: string) {
    const catalogMatch = ingredientId ? ingredientsCatalog.find((i) => i.id === ingredientId) : null;
    if (catalogMatch?.referenceUnitCost == null) return "";
    return String(Math.round(catalogMatch.referenceUnitCost * (Number(quantity) || 1) * 100) / 100);
  }

  async function handleScanDetected(code: string) {
    setScannerOpen(false);
    setScanBusy(true);
    // Cada escaneo nuevo reemplaza cualquier confirmación pendiente anterior, nunca se acumulan.
    setScanPending(null);
    try {
      const result = await lookupBarcode(code);

      if (result.matchedIngredient) {
        const pendingItem = items.find((i) => i.ingredientId === result.matchedIngredient!.id && !grabbed[i.id]);
        if (pendingItem) {
          setScanPending({
            targetListItemId: pendingItem.id,
            targetListItemName: pendingItem.ingredientName,
            targetListItemUnit: pendingItem.unit,
            ingredient: {
              ingredientId: result.matchedIngredient.id,
              name: result.matchedIngredient.name,
              category: result.matchedIngredient.category,
              defaultUnit: result.matchedIngredient.defaultUnit,
              typicalShelfLifeDays: null,
            },
            quantity: String(pendingItem.neededQuantity),
            cost: String(Math.round((pendingItem.estimatedUnitCost ?? 0) * pendingItem.neededQuantity * 100) / 100),
            scannedBarcode: null,
            note: "✅ Ya estaba en tu lista.",
          });
          return;
        }
        setScanPending({
          targetListItemId: null,
          targetListItemName: null,
          targetListItemUnit: null,
          ingredient: {
            ingredientId: result.matchedIngredient.id,
            name: result.matchedIngredient.name,
            category: result.matchedIngredient.category,
            defaultUnit: result.matchedIngredient.defaultUnit,
            typicalShelfLifeDays: null,
          },
          quantity: "1",
          cost: suggestedCostFor(result.matchedIngredient.id, "1"),
          scannedBarcode: null,
          note: "➕ No estaba en la lista, pero ya lo conocía.",
        });
        return;
      }

      if (result.suggestion) {
        setScanPending({
          targetListItemId: null,
          targetListItemName: null,
          targetListItemUnit: null,
          ingredient: { ingredientId: null, name: result.suggestion.name, category: "PANTRY", defaultUnit: "UNIT", typicalShelfLifeDays: null },
          quantity: "1",
          cost: "",
          scannedBarcode: code,
          note: `🔎 No lo tenía guardado. OpenFoodFacts dice que es "${result.suggestion.name}" — confirmalo o cambialo.`,
        });
        return;
      }

      setScanPending({
        targetListItemId: null,
        targetListItemName: null,
        targetListItemUnit: null,
        ingredient: { ingredientId: null, name: "", category: "PANTRY", defaultUnit: "UNIT", typicalShelfLifeDays: null },
        quantity: "1",
        cost: "",
        scannedBarcode: code,
        note: "🤷 No reconocí ese código. Buscá el producto por nombre si ya lo tenés cargado, o escribilo como nuevo.",
      });
    } finally {
      setScanBusy(false);
    }
  }

  function confirmScanPending() {
    if (!scanPending) return;
    if (scanPending.targetListItemId) {
      const id = scanPending.targetListItemId;
      setQuantities((q) => ({ ...q, [id]: scanPending.quantity }));
      setCosts((c) => ({ ...c, [id]: scanPending.cost }));
      setGrabbed((g) => ({ ...g, [id]: true }));
      setCombo((c) => c + 1);
    } else {
      setExtraRows((rs) => [
        ...rs,
        {
          key: extraKeySeq++,
          ingredient: scanPending.ingredient,
          quantity: scanPending.quantity,
          cost: scanPending.cost,
          scannedBarcode: scanPending.scannedBarcode,
        },
      ]);
    }
    setScanPending(null);
  }

  function cancelScanPending() {
    setScanPending(null);
  }

  function updateScanPending(patch: Partial<ScanPending>) {
    setScanPending((p) => (p ? { ...p, ...patch } : p));
  }

  function handleScanPendingIngredientChange(value: IngredientPickerValue) {
    setScanPending((p) => {
      if (!p) return p;
      const suggested = value.ingredientId ? suggestedCostFor(value.ingredientId, p.quantity) : p.cost;
      return { ...p, ingredient: value, cost: suggested || p.cost };
    });
  }

  function updateExtraRow(key: number, patch: Partial<ExtraRow>) {
    setExtraRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function handleExtraIngredientChange(key: number, value: IngredientPickerValue) {
    setExtraRows((rs) =>
      rs.map((r) => {
        if (r.key !== key) return r;
        const catalogMatch = value.ingredientId ? ingredientsCatalog.find((i) => i.id === value.ingredientId) : null;
        const shouldSuggestCost = catalogMatch?.referenceUnitCost != null && (!r.cost || Number(r.cost) === 0);
        const suggestedCost = shouldSuggestCost
          ? String(Math.round(catalogMatch!.referenceUnitCost! * (Number(r.quantity) || 1) * 100) / 100)
          : r.cost;
        return { ...r, ingredient: value, cost: suggestedCost };
      })
    );
  }

  function removeExtraRow(key: number) {
    setExtraRows((rs) => rs.filter((r) => r.key !== key));
  }

  function handleFinish(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const listItems = items
      .filter((i) => grabbed[i.id])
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
        scannedBarcode: r.scannedBarcode ?? null,
      }));

    const allItems = [...listItems, ...extras];
    if (allItems.length === 0) {
      setError("Agarrá al menos un item para terminar la compra.");
      return;
    }

    startTransition(async () => {
      try {
        await submitPurchase({ shoppingListId, store: null, notes: "Modo Súper", items: allItems });
        window.localStorage.removeItem(storageKey(shoppingListId));
        router.push(`/compras/${shoppingListId}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo registrar la compra.");
      }
    });
  }

  const isComplete = totalItems > 0 && grabbedCount === totalItems;

  return (
    <form onSubmit={handleFinish} className="pb-32">
      <div className="mb-5 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          disabled={scanBusy}
          className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-pill bg-stone-900 px-5 text-sm font-extrabold text-white shadow-sm hover:bg-stone-700 disabled:opacity-60"
        >
          <i className="ph ph-barcode text-lg" aria-hidden="true" />
          {scanBusy ? "Buscando..." : "Escanear código de barras"}
        </button>
      </div>

      {scannerOpen && <BarcodeScanner onDetected={handleScanDetected} onClose={() => setScannerOpen(false)} />}

      {scanPending && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={cancelScanPending}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-t-2xl bg-surface p-5 shadow-lg sm:rounded-2xl"
          >
            <p className="mb-3 text-sm font-bold text-stone-600">{scanPending.note}</p>

            {scanPending.targetListItemId ? (
              <p className="mb-4 font-display text-xl font-semibold text-stone-900">{scanPending.targetListItemName}</p>
            ) : (
              <div className="mb-4">
                <IngredientPicker
                  ingredients={ingredientsCatalog}
                  value={scanPending.ingredient}
                  onChange={handleScanPendingIngredientChange}
                />
              </div>
            )}

            <div className="mb-5 grid grid-cols-2 gap-3">
              <label>
                <span className="mb-1 block text-xs font-bold text-stone-500">
                  Cantidad ({unitLabels[scanPending.targetListItemUnit ?? scanPending.ingredient.defaultUnit]})
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  autoFocus
                  value={scanPending.quantity}
                  onChange={(e) => updateScanPending({ quantity: e.target.value })}
                  className="money h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-base font-semibold shadow-sm"
                />
              </label>
              <label>
                <span className="mb-1 block text-xs font-bold text-stone-500">Costo</span>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-bold text-stone-500">$</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={scanPending.cost}
                    onChange={(e) => updateScanPending({ cost: e.target.value })}
                    className="money h-12 w-full rounded-sm border border-stone-300 bg-surface pl-7 pr-3 text-base font-semibold shadow-sm"
                  />
                </div>
              </label>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={cancelScanPending}
                className="flex h-12 flex-1 items-center justify-center rounded-md bg-stone-100 text-sm font-extrabold text-stone-600 hover:bg-stone-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmScanPending}
                disabled={!scanPending.targetListItemId && !scanPending.ingredient.name.trim()}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-tomate-500 text-sm font-extrabold text-white hover:bg-tomate-600 disabled:opacity-60"
              >
                <i className="ph-bold ph-check-circle text-lg" aria-hidden="true" />
                {scanPending.targetListItemId ? "Marcar como agarrado" : "Agregar a la compra"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {grouped.map(({ category, rows, allGrabbed }) => {
          const meta = CATEGORY_META[category];
          return (
            <section key={category}>
              <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold text-stone-900">
                <span aria-hidden="true" className="text-2xl">
                  {meta.emoji}
                </span>
                {meta.label}
                {allGrabbed && (
                  <span
                    className="inline-flex items-center gap-1 rounded-pill bg-albahaca-100 px-2 py-0.5 text-[10.5px] font-bold text-albahaca-700"
                    style={!reducedMotion ? { animation: "pop-in 260ms cubic-bezier(0.34,1.56,0.64,1)" } : undefined}
                  >
                    <i className="ph-bold ph-check text-[10px]" aria-hidden="true" />
                    lista
                  </span>
                )}
              </h2>
              <ul className="space-y-2">
                {rows.map((item) => {
                  const isGrabbed = !!grabbed[item.id];
                  const isJustGrabbed = !!justGrabbed[item.id];
                  const tier = confettiTier[item.id] ?? 2;
                  const dots = isJustGrabbed && !reducedMotion ? CONFETTI_DOTS.slice(0, tier) : [];

                  const fillTransition = reducedMotion
                    ? "clip-path 100ms linear"
                    : isGrabbed
                      ? "clip-path 220ms cubic-bezier(0.34,1.56,0.64,1)"
                      : "clip-path 180ms cubic-bezier(0.4,0,1,1)";
                  const strikeTransition = reducedMotion
                    ? "width 100ms linear"
                    : isGrabbed
                      ? "width 200ms ease-in-out 260ms"
                      : "width 150ms ease-in";
                  const checkAnimation = reducedMotion
                    ? "fade-in-simple 100ms linear both"
                    : "bounce-check 260ms cubic-bezier(0.34,1.56,0.64,1) 220ms both";

                  return (
                    <li
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isGrabbed}
                      aria-label={`${item.ingredientName}, ${item.neededQuantity} ${unitLabels[item.unit]}`}
                      onClick={() => toggleGrab(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleGrab(item.id);
                        }
                      }}
                      className={`relative min-h-[64px] cursor-pointer overflow-visible rounded-lg border transition-colors duration-200 ${
                        isGrabbed
                          ? "border-albahaca-300 bg-albahaca-100"
                          : item.dueNow
                            ? "border-stone-200 bg-surface"
                            : "border-stone-200 bg-stone-50 opacity-70"
                      }`}
                      style={isJustGrabbed && !reducedMotion ? { animation: "row-thud 180ms ease-out" } : undefined}
                    >
                      <div className="flex min-h-[64px] items-center gap-3 px-4 py-3">
                        <span className="relative h-11 w-11 flex-none overflow-hidden rounded-pill bg-stone-200" aria-hidden="true">
                          <span
                            className="absolute inset-0 bg-albahaca-500"
                            style={{
                              clipPath: isGrabbed ? "inset(0% 0 0 0)" : "inset(100% 0 0 0)",
                              transition: fillTransition,
                            }}
                          />
                          {!isGrabbed && (
                            <span className="absolute inset-0 flex items-center justify-center text-stone-500">
                              <i className="ph ph-shopping-cart-simple text-xl" />
                            </span>
                          )}
                          {isGrabbed && (
                            <span
                              className="absolute inset-0 flex items-center justify-center text-white"
                              style={{ animation: checkAnimation }}
                            >
                              <i className="ph-bold ph-check text-xl" />
                            </span>
                          )}
                          {dots.length > 0 && (
                            <span className="pointer-events-none absolute -left-1.5 -top-1.5 h-0 w-0">
                              {dots.map((dot, index) => (
                                <span
                                  key={index}
                                  className={`animate-confetti absolute h-1.5 w-1.5 rounded-full ${dot.color}`}
                                  style={
                                    {
                                      "--fly-to": `translate(${dot.dx}px,${dot.dy}px)`,
                                      animationDelay: `${index * 30}ms`,
                                    } as CSSProperties
                                  }
                                />
                              ))}
                            </span>
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span
                            className="relative inline-block font-bold"
                            style={{ color: isGrabbed ? "var(--color-stone-400)" : "var(--color-stone-900)", transition: "color 200ms ease-in-out" }}
                          >
                            {item.ingredientName}
                            <span
                              className="absolute left-0 top-1/2 h-0.5 bg-stone-400"
                              style={{ width: isGrabbed ? "100%" : "0%", transition: strikeTransition }}
                              aria-hidden="true"
                            />
                          </span>
                          {isGrabbed ? (
                            <span
                              onClick={(e) => e.stopPropagation()}
                              className="mt-0.5 flex items-center gap-1"
                            >
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                value={quantities[item.id] ?? ""}
                                onChange={(e) => setQuantities((q) => ({ ...q, [item.id]: e.target.value }))}
                                className="money h-6 w-14 rounded-sm border border-stone-300 bg-white px-1 text-xs font-bold text-stone-700 focus:outline-none"
                              />
                              <span className="text-xs font-bold text-stone-500">{unitLabels[item.unit]}</span>
                            </span>
                          ) : (
                            <span className="block text-xs font-bold text-stone-500">
                              {item.neededQuantity} {unitLabels[item.unit]}
                              {!item.dueNow && " · para después"}
                            </span>
                          )}
                        </span>

                        {!isGrabbed && item.estimatedUnitCost !== null && (
                          <span className="money flex-none text-sm font-bold text-stone-400">
                            {formatMoney(item.neededQuantity * item.estimatedUnitCost)}
                          </span>
                        )}

                        {isGrabbed && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex flex-none items-center gap-1 rounded-sm bg-white px-2 py-1.5 shadow-sm"
                            style={{ animation: reducedMotion ? "fade-in-simple 100ms linear both" : "fade-in-simple 180ms ease-out 320ms both" }}
                          >
                            <span className="text-xs font-bold text-albahaca-700">$</span>
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={costs[item.id] ?? ""}
                              onChange={(e) => setCosts((c) => ({ ...c, [item.id]: e.target.value }))}
                              className="money w-16 border-none bg-transparent text-sm font-extrabold text-stone-800 focus:outline-none"
                            />
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <section className="rounded-lg border border-dashed border-stone-300 bg-surface p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-semibold text-stone-900">¿Algo que no estaba en la lista?</h3>
            <button
              type="button"
              onClick={addExtraRow}
              className="inline-flex min-h-11 items-center gap-1 rounded-pill bg-tomate-100 px-3 text-xs font-extrabold text-tomate-700 hover:bg-tomate-200"
            >
              <i className="ph ph-plus text-sm" aria-hidden="true" />
              agregar
            </button>
          </div>
          <div className="space-y-2">
            {extraRows.map((row) => (
              <div key={row.key} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_96px_112px_44px]">
                <IngredientPicker
                  ingredients={ingredientsCatalog}
                  value={row.ingredient}
                  onChange={(v) => handleExtraIngredientChange(row.key, v)}
                />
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
          </div>
        </section>

        {error && <p className="rounded-md bg-guindilla-100 px-4 py-3 text-sm font-bold text-guindilla-700">{error}</p>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-surface/95 px-4 py-3 shadow-lg backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <div className="mb-2 h-2.5 overflow-hidden rounded-pill bg-stone-200">
            <div
              className="h-full rounded-pill bg-albahaca-500"
              style={{
                width: `${progressPct}%`,
                transition: reducedMotion ? "width 100ms linear" : "width 260ms cubic-bezier(0.34,1.56,0.64,1)",
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm">
              <span
                className="inline-block font-extrabold text-stone-900"
                style={checkpointPop ? { animation: "pop-in 240ms cubic-bezier(0.34,1.56,0.64,1)" } : undefined}
              >
                {grabbedCount}/{totalItems}
              </span>
              <span className="font-bold text-stone-500"> agarrados</span>
              <span className="money ml-3 font-bold text-stone-500">
                {formatMoney(realTotalSoFar)} <span className="text-stone-400">de ~{formatMoney(estimatedTotal)}</span>
              </span>
            </div>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-tomate-500 px-5 text-sm font-extrabold text-white shadow-sm hover:bg-tomate-600 disabled:opacity-60"
              style={isComplete && !reducedMotion ? { animation: "glow-pulse 1.8s ease-in-out infinite" } : undefined}
            >
              <i className="ph-bold ph-flag-checkered text-lg" aria-hidden="true" />
              {pending ? "Guardando..." : "Terminar compra"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
