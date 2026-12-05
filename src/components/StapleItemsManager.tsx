"use client";

import { useState, useTransition } from "react";
import { removeStapleItemAction, setStapleItemAction } from "../app/surtido/actions";
import IngredientPicker, { type IngredientOption, type IngredientPickerValue } from "./IngredientPicker";
import { unitLabels } from "../../lib/format";

export interface StapleItemValue {
  ingredientId: string;
  name: string;
  defaultUnit: IngredientOption["defaultUnit"];
  quantity: number;
}

function emptyIngredient(): IngredientPickerValue {
  return { ingredientId: null, name: "", category: "PANTRY", defaultUnit: "UNIT", typicalShelfLifeDays: null };
}

export default function StapleItemsManager({
  ingredients,
  staples,
}: {
  ingredients: IngredientOption[];
  staples: StapleItemValue[];
}) {
  const [newItem, setNewItem] = useState<IngredientPickerValue>(emptyIngredient());
  const [newQuantity, setNewQuantity] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function addStaple() {
    setError(null);
    if (!newItem.name.trim() || !Number(newQuantity) || Number(newQuantity) <= 0) {
      return setError("Completá el ingrediente y una cantidad mayor a 0.");
    }
    startTransition(async () => {
      try {
        await setStapleItemAction({
          ingredientId: newItem.ingredientId,
          newIngredient: newItem.ingredientId
            ? undefined
            : { name: newItem.name, category: newItem.category, defaultUnit: newItem.defaultUnit },
          quantity: Number(newQuantity),
        });
        setNewItem(emptyIngredient());
        setNewQuantity("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo agregar.");
      }
    });
  }

  function updateQuantity(ingredientId: string, quantity: string) {
    const parsed = Number(quantity);
    if (!parsed || parsed <= 0) return;
    startTransition(async () => {
      await setStapleItemAction({ ingredientId, quantity: parsed });
    });
  }

  function remove(ingredientId: string) {
    startTransition(async () => {
      await removeStapleItemAction(ingredientId);
    });
  }

  return (
    <div>
      {staples.length === 0 ? (
        <p className="mb-4 text-sm font-medium text-stone-400">
          Todavía no agregaste básicos. Sumá café, yerba, papel higiénico, etc.
        </p>
      ) : (
        <ul className="mb-4 grid gap-x-6 md:grid-cols-2 xl:grid-cols-3">
          {staples.map((s) => (
            <li key={s.ingredientId} className="flex items-center justify-between gap-2 border-b border-stone-200 py-3">
              <span className="min-w-0 flex-1 font-bold text-stone-800">{s.name}</span>
              <input
                type="number"
                min={0}
                step="0.01"
                defaultValue={s.quantity}
                onBlur={(e) => updateQuantity(s.ingredientId, e.target.value)}
                className="money h-10 w-20 rounded-sm border border-stone-300 bg-surface px-2 text-sm font-semibold shadow-sm"
              />
              <span className="w-14 text-xs font-bold text-stone-400">{unitLabels[s.defaultUnit]}</span>
              <button
                type="button"
                disabled={pending}
                onClick={() => remove(s.ingredientId)}
                className="flex h-10 w-10 flex-none items-center justify-center rounded-pill text-stone-400 hover:bg-guindilla-100 hover:text-guindilla-700"
                aria-label={"Quitar " + s.name}
              >
                <i className="ph ph-trash text-base" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px_44px] sm:items-start">
        <div className="min-w-0">
          <IngredientPicker ingredients={ingredients} value={newItem} onChange={setNewItem} />
        </div>
        <input
          type="number"
          min={0}
          step="0.01"
          placeholder="Cant."
          value={newQuantity}
          onChange={(e) => setNewQuantity(e.target.value)}
          className="money h-11 rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
        />
        <button
          type="button"
          disabled={pending}
          onClick={addStaple}
          className="flex h-11 w-11 items-center justify-center rounded-pill bg-tomate-100 text-tomate-700 hover:bg-tomate-200 disabled:opacity-60"
          aria-label="Agregar básico"
        >
          <i className="ph ph-plus text-base" aria-hidden="true" />
        </button>
      </div>
      {error && <p className="mt-2 text-xs font-bold text-guindilla-700">{error}</p>}
    </div>
  );
}
