"use client";

import { useMemo, useState } from "react";
import { addPlannedRecipe } from "../app/surtido/actions";

export interface SearchableRecipe {
  id: string;
  name: string;
  emoji: string | null;
}

export default function ManualRecipeSearch({ planId, recipes }: { planId: string; recipes: SearchableRecipe[] }) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return recipes.filter((r) => r.name.toLowerCase().includes(q)).slice(0, 20);
  }, [query, recipes]);

  return (
    <div>
      <div className="relative mb-4 max-w-sm">
        <i
          className="ph ph-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nombre..."
          className="h-11 w-full rounded-sm border border-stone-300 bg-surface pl-9 pr-3 text-sm font-semibold shadow-sm"
        />
      </div>

      {query.trim() && (
        <ul className="grid gap-x-6 md:grid-cols-2 xl:grid-cols-3">
          {results.length === 0 ? (
            <li className="py-3 text-sm font-medium text-stone-400">No encontramos recetas con &quot;{query}&quot;.</li>
          ) : (
            results.map((recipe) => (
              <li key={recipe.id} className="border-b border-stone-200 py-3">
                <p className="font-display text-base font-semibold leading-tight text-stone-900">
                  {recipe.emoji ? <span aria-hidden="true">{recipe.emoji} </span> : null}
                  {recipe.name}
                </p>
                <form action={addPlannedRecipe.bind(null, planId, recipe.id)} className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    name="batches"
                    min={0}
                    max={12}
                    defaultValue={1}
                    className="money h-10 w-20 rounded-sm border border-stone-300 bg-surface px-2 text-sm font-semibold shadow-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-10 items-center rounded-pill bg-tomate-100 px-3 text-xs font-extrabold text-tomate-700 hover:bg-tomate-200"
                  >
                    agregar
                  </button>
                </form>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
