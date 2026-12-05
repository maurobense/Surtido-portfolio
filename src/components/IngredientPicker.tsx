"use client";

import { useMemo, useState } from "react";
import { categoryLabels, unitLabels } from "../../lib/format";
import type { FoodCategory, Unit } from "@prisma/client";

export interface IngredientOption {
  id: string;
  name: string;
  category: FoodCategory;
  defaultUnit: Unit;
  referenceUnitCost: number | null;
}

export interface IngredientPickerValue {
  ingredientId: string | null;
  name: string;
  category: FoodCategory;
  defaultUnit: Unit;
  typicalShelfLifeDays: number | null;
}

const categories = Object.keys(categoryLabels) as FoodCategory[];
const units = Object.keys(unitLabels) as Unit[];

export default function IngredientPicker({
  ingredients,
  value,
  onChange,
}: {
  ingredients: IngredientOption[];
  value: IngredientPickerValue;
  onChange: (value: IngredientPickerValue) => void;
}) {
  const [query, setQuery] = useState(value.name);
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    if (!query.trim()) return ingredients.slice(0, 8);
    const q = query.trim().toLowerCase();
    return ingredients.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 8);
  }, [ingredients, query]);

  const exactMatch = ingredients.find((i) => i.name.toLowerCase() === query.trim().toLowerCase());

  function selectExisting(ing: IngredientOption) {
    setQuery(ing.name);
    setOpen(false);
    onChange({
      ingredientId: ing.id,
      name: ing.name,
      category: ing.category,
      defaultUnit: ing.defaultUnit,
      typicalShelfLifeDays: value.typicalShelfLifeDays,
    });
  }

  function handleTyping(text: string) {
    setQuery(text);
    setOpen(true);
    const match = ingredients.find((i) => i.name.toLowerCase() === text.trim().toLowerCase());
    if (match) {
      onChange({ ...value, ingredientId: match.id, name: match.name, category: match.category, defaultUnit: match.defaultUnit });
    } else {
      onChange({ ...value, ingredientId: null, name: text });
    }
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => handleTyping(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Ej: tomate, pollo, arroz..."
        className="h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-stone-200 bg-surface text-sm shadow-lg">
          {matches.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => selectExisting(m)}
                className="w-full px-3 py-2 text-left font-semibold hover:bg-tomate-100 hover:text-tomate-700"
              >
                {m.name}
                <span className="ml-2 text-xs font-bold text-stone-400">{categoryLabels[m.category]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!exactMatch && query.trim().length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-2 rounded-md border border-mostaza-300 bg-mostaza-100 p-3">
          <p className="col-span-2 text-xs font-bold text-mostaza-900">
            &quot;{query.trim()}&quot; es nuevo - se va a crear como ingrediente.
          </p>
          <select
            value={value.category}
            onChange={(e) => onChange({ ...value, category: e.target.value as FoodCategory })}
            className="h-10 rounded-sm border border-stone-300 bg-surface px-2 text-xs font-semibold"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryLabels[c]}
              </option>
            ))}
          </select>
          <select
            value={value.defaultUnit}
            onChange={(e) => onChange({ ...value, defaultUnit: e.target.value as Unit })}
            className="h-10 rounded-sm border border-stone-300 bg-surface px-2 text-xs font-semibold"
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {unitLabels[u]}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            placeholder="Vida útil (días, opcional)"
            value={value.typicalShelfLifeDays ?? ""}
            onChange={(e) => onChange({ ...value, typicalShelfLifeDays: e.target.value ? Number(e.target.value) : null })}
            className="col-span-2 h-10 rounded-sm border border-stone-300 bg-surface px-2 text-xs font-semibold"
          />
        </div>
      )}
    </div>
  );
}
