"use client";

import { useMemo, useState } from "react";

export interface ComponentRecipeOption {
  id: string;
  name: string;
  emoji: string | null;
  servings: number;
}

export default function RecipeComponentPicker({
  recipes,
  value,
  onChange,
}: {
  recipes: ComponentRecipeOption[];
  value: string | null;
  onChange: (recipeId: string) => void;
}) {
  const selected = recipes.find((r) => r.id === value) ?? null;
  const [query, setQuery] = useState(selected?.name ?? "");
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = q ? recipes.filter((r) => r.name.toLowerCase().includes(q)) : recipes;
    return pool.slice(0, 8);
  }, [recipes, query]);

  function select(recipe: ComponentRecipeOption) {
    setQuery(recipe.name);
    setOpen(false);
    onChange(recipe.id);
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Buscar receta preparada..."
        className="h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-stone-200 bg-surface text-sm shadow-lg">
          {matches.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => select(r)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left font-semibold hover:bg-tomate-100 hover:text-tomate-700"
              >
                {r.emoji ? <span aria-hidden="true">{r.emoji}</span> : null}
                {r.name}
                <span className="ml-auto text-xs font-bold text-stone-400">rinde {r.servings}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && matches.length === 0 && (
        <p className="absolute z-20 mt-1 w-full rounded-md border border-stone-200 bg-surface px-3 py-2 text-xs font-medium text-stone-400 shadow-lg">
          Ninguna receta coincide.
        </p>
      )}
    </div>
  );
}
