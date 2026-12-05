"use client";

import type { FormEvent } from "react";
import { useState, useTransition } from "react";
import { saveRecipe, type SaveRecipeInput } from "../app/recetas/actions";
import IngredientPicker, { type IngredientOption, type IngredientPickerValue } from "./IngredientPicker";
import RecipeComponentPicker, { type ComponentRecipeOption } from "./RecipeComponentPicker";
import { mealTypeLabels, prepTypeLabels } from "../../lib/format";
import type { MealType, RecipePrepType } from "@prisma/client";

const prepTypeOptions = Object.keys(prepTypeLabels) as RecipePrepType[];
const mealTypeOptions = Object.keys(mealTypeLabels) as MealType[];

interface Row {
  key: number;
  ingredient: IngredientPickerValue;
  quantity: string;
}

interface ComponentRow {
  key: number;
  componentRecipeId: string | null;
  portionsNeeded: string;
}

function emptyIngredient(): IngredientPickerValue {
  return { ingredientId: null, name: "", category: "FRESH", defaultUnit: "UNIT", typicalShelfLifeDays: null };
}

export interface RecipeFormInitial {
  id?: string;
  name: string;
  servings: number;
  prepType: RecipePrepType;
  tags: string[];
  instructions: string;
  estimatedMinutes: number | null;
  emoji?: string | null;
  mealTypes?: MealType[];
  ingredients: { ingredientId: string; name: string; category: IngredientOption["category"]; defaultUnit: IngredientOption["defaultUnit"]; quantity: number }[];
  components?: { componentRecipeId: string; portionsNeeded: number }[];
}

let rowKeySeq = 0;
let componentRowKeySeq = 0;

export default function RecipeForm({
  ingredients,
  availableComponents,
  initial,
}: {
  ingredients: IngredientOption[];
  availableComponents: ComponentRecipeOption[];
  initial?: RecipeFormInitial;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [emoji, setEmoji] = useState(initial?.emoji ?? "");
  const [servings, setServings] = useState(String(initial?.servings ?? 4));
  const [prepType, setPrepType] = useState<RecipePrepType>(initial?.prepType ?? "DAILY_FRESH");
  const [mealTypes, setMealTypes] = useState<MealType[]>(initial?.mealTypes ?? []);
  const [tags, setTags] = useState(initial?.tags.join(", ") ?? "");
  const [instructions, setInstructions] = useState(initial?.instructions ?? "");
  const [estimatedMinutes, setEstimatedMinutes] = useState(initial?.estimatedMinutes ? String(initial.estimatedMinutes) : "");
  const [rows, setRows] = useState<Row[]>(
    initial?.ingredients.length
      ? initial.ingredients.map((i) => ({
          key: rowKeySeq++,
          ingredient: {
            ingredientId: i.ingredientId,
            name: i.name,
            category: i.category,
            defaultUnit: i.defaultUnit,
            typicalShelfLifeDays: null,
          },
          quantity: String(i.quantity),
        }))
      : [{ key: rowKeySeq++, ingredient: emptyIngredient(), quantity: "" }]
  );
  const [componentRows, setComponentRows] = useState<ComponentRow[]>(
    initial?.components?.map((c) => ({
      key: componentRowKeySeq++,
      componentRecipeId: c.componentRecipeId,
      portionsNeeded: String(c.portionsNeeded),
    })) ?? []
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggleMealType(type: MealType) {
    setMealTypes((current) =>
      current.includes(type) ? current.filter((t) => t !== type) : [...current, type]
    );
  }

  function updateRow(key: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addRow() {
    setRows((rs) => [...rs, { key: rowKeySeq++, ingredient: emptyIngredient(), quantity: "" }]);
  }

  function removeRow(key: number) {
    setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : rs));
  }

  function updateComponentRow(key: number, patch: Partial<ComponentRow>) {
    setComponentRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addComponentRow() {
    setComponentRows((rs) => [...rs, { key: componentRowKeySeq++, componentRecipeId: null, portionsNeeded: "" }]);
  }

  function removeComponentRow(key: number) {
    setComponentRows((rs) => rs.filter((r) => r.key !== key));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) return setError("Ponele un nombre a la receta.");
    const servingsNum = Number(servings);
    if (!servingsNum || servingsNum <= 0) return setError("El rendimiento (porciones) tiene que ser mayor a 0.");
    if (rows.some((r) => !r.ingredient.name.trim() || !Number(r.quantity) || Number(r.quantity) <= 0)) {
      return setError("Completá todos los ingredientes con nombre y cantidad.");
    }
    if (componentRows.some((r) => !r.componentRecipeId || !Number(r.portionsNeeded) || Number(r.portionsNeeded) <= 0)) {
      return setError("Completá todos los componentes con receta y porciones.");
    }

    const input: SaveRecipeInput = {
      id: initial?.id,
      name,
      emoji: emoji.trim() || null,
      servings: servingsNum,
      prepType,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      instructions: instructions || null,
      estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : null,
      mealTypes,
      ingredients: rows.map((r) => ({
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
      })),
      components: componentRows.map((r) => ({
        componentRecipeId: r.componentRecipeId as string,
        portionsNeeded: Number(r.portionsNeeded),
      })),
    };

    startTransition(async () => {
      try {
        await saveRecipe(input);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo guardar la receta.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-3 md:grid-cols-[88px_minmax(0,1fr)_120px]">
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Emoji</label>
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            maxLength={4}
            placeholder="🍝"
            className="h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-center text-2xl shadow-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Nombre de la receta</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Rinde</label>
          <input
            type="number"
            min={1}
            value={servings}
            onChange={(e) => setServings(e.target.value)}
            className="money h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Tipo</label>
          <select
            value={prepType}
            onChange={(e) => setPrepType(e.target.value as RecipePrepType)}
            className="h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          >
            {prepTypeOptions.map((p) => (
              <option key={p} value={p}>
                {prepTypeLabels[p]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Tiempo estimado</label>
          <input
            type="number"
            min={0}
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(e.target.value)}
            placeholder="min"
            className="money h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Tags</label>
          <input
            placeholder="barato, rápido, freezer"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-stone-500">
          ¿Para qué comida? <span className="font-medium text-stone-400">(dejalo vacío si sirve para cualquiera)</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {mealTypeOptions.map((type) => {
            const active = mealTypes.includes(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => toggleMealType(type)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-pill px-4 text-sm font-bold transition ${
                  active ? "bg-tomate-500 text-white shadow-sm" : "bg-stone-100 text-stone-600 hover:bg-tomate-100 hover:text-tomate-700"
                }`}
              >
                {mealTypeLabels[type]}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <label className="text-xs font-bold text-stone-500">Ingredientes para el total de porciones</label>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex min-h-11 items-center gap-1 rounded-pill bg-tomate-100 px-3 text-xs font-extrabold text-tomate-700 hover:bg-tomate-200"
          >
            <i className="ph ph-plus text-sm" aria-hidden="true" />
            agregar ingrediente
          </button>
        </div>
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.key} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_112px_56px_44px] sm:items-start">
              <div className="min-w-0">
                <IngredientPicker
                  ingredients={ingredients}
                  value={row.ingredient}
                  onChange={(v) => updateRow(row.key, { ingredient: v })}
                />
              </div>
              <input
                type="number"
                min={0}
                step="0.01"
                placeholder="Cant."
                value={row.quantity}
                onChange={(e) => updateRow(row.key, { quantity: e.target.value })}
                className="money h-11 rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
              />
              <span className="flex h-11 items-center text-xs font-bold text-stone-400">
                {row.ingredient.defaultUnit ? row.ingredient.defaultUnit : ""}
              </span>
              <button
                type="button"
                onClick={() => removeRow(row.key)}
                className="flex h-11 w-11 items-center justify-center rounded-pill text-stone-400 hover:bg-guindilla-100 hover:text-guindilla-700"
                aria-label="Quitar ingrediente"
              >
                <i className="ph ph-x text-base" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {availableComponents.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div>
              <label className="text-xs font-bold text-stone-500">Componentes de lote preparado</label>
              <p className="text-xs font-medium text-stone-400">
                Para el total de porciones, ¿necesita porciones ya cocinadas de otra receta? (ej: milanesas para &quot;milanesas con puré&quot;)
              </p>
            </div>
            <button
              type="button"
              onClick={addComponentRow}
              className="inline-flex min-h-11 flex-none items-center gap-1 rounded-pill bg-tomate-100 px-3 text-xs font-extrabold text-tomate-700 hover:bg-tomate-200"
            >
              <i className="ph ph-plus text-sm" aria-hidden="true" />
              agregar componente
            </button>
          </div>
          <div className="space-y-2">
            {componentRows.map((row) => (
              <div key={row.key} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_140px_44px] sm:items-start">
                <div className="min-w-0">
                  <RecipeComponentPicker
                    recipes={availableComponents}
                    value={row.componentRecipeId}
                    onChange={(id) => updateComponentRow(row.key, { componentRecipeId: id })}
                  />
                </div>
                <input
                  type="number"
                  min={0}
                  step="1"
                  placeholder="Porciones"
                  value={row.portionsNeeded}
                  onChange={(e) => updateComponentRow(row.key, { portionsNeeded: e.target.value })}
                  className="money h-11 rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => removeComponentRow(row.key)}
                  className="flex h-11 w-11 items-center justify-center rounded-pill text-stone-400 hover:bg-guindilla-100 hover:text-guindilla-700"
                  aria-label="Quitar componente"
                >
                  <i className="ph ph-x text-base" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-bold text-stone-500">Instrucciones</label>
        <textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          rows={4}
          className="w-full rounded-sm border border-stone-300 bg-surface px-3 py-2 text-sm font-medium shadow-sm"
        />
      </div>

      {error && <p className="rounded-md bg-guindilla-100 px-4 py-3 text-sm font-bold text-guindilla-700">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-tomate-500 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-tomate-600 active:scale-[0.97] disabled:opacity-60"
      >
        <i className="ph-bold ph-check-circle text-lg" aria-hidden="true" />
        {pending ? "Guardando..." : "Guardar receta"}
      </button>
    </form>
  );
}
