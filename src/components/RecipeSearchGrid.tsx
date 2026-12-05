"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatMoney, prepTypeLabels } from "../../lib/format";
import Canasto from "./design/Canasto";
import RecipeFavoriteButton from "./design/RecipeFavoriteButton";
import type { RecipePrepType } from "@prisma/client";

export interface SearchableRecipeCard {
  id: string;
  name: string;
  emoji: string | null;
  servings: number;
  prepType: RecipePrepType;
  estimatedMinutes: number | null;
  costPerPortion: number;
  tags: string[];
  isFavorite: boolean;
}

export default function RecipeSearchGrid({ recipes }: { recipes: SearchableRecipeCard[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter((r) => r.name.toLowerCase().includes(q));
  }, [query, recipes]);

  return (
    <div>
      <form className="mb-6 flex gap-2" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="relative flex-1 max-w-sm">
          <i
            className="ph ph-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar receta por nombre..."
            className="h-11 w-full rounded-pill border border-stone-300 bg-surface pl-9 pr-3 text-sm font-semibold shadow-sm"
          />
        </div>
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="inline-flex min-h-11 items-center rounded-pill bg-stone-100 px-4 text-xs font-extrabold text-stone-600 hover:bg-stone-200"
          >
            limpiar
          </button>
        )}
      </form>

      {filtered.length === 0 ? (
        <section className="rounded-lg border border-stone-200 bg-surface p-8 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Canasto variant="encouraging" size="md" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-stone-900">
                {query ? `Ninguna receta coincide con "${query}"` : "Todavía no hay recetas"}
              </h2>
              <p className="mt-2 max-w-xl text-sm font-medium text-stone-600">
                {query
                  ? "Probá con otra palabra o revisá cómo la escribiste."
                  : "Cargá una y Surtido empieza a recomendarte qué cocinar con lo que ya tenés."}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <div>
          {query && (
            <p className="mb-3 text-xs font-bold text-stone-500">
              {filtered.length} {filtered.length === 1 ? "resultado" : "resultados"} para &quot;{query}&quot;
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((recipe) => (
              <article
                key={recipe.id}
                className="relative rounded-lg border border-stone-200 bg-surface p-5 shadow-sm transition hover:border-tomate-300 hover:shadow-md"
              >
                <RecipeFavoriteButton recipeId={recipe.id} initialFavorite={recipe.isFavorite} recipeName={recipe.name} />
                <Link href={`/recetas/${recipe.id}`} className="block pr-10 hover:no-underline">
                  <div className="mb-3 text-[42px] leading-none" aria-hidden="true">
                    {recipe.emoji ?? "🍲"}
                  </div>
                  <h2 className="font-display text-xl font-semibold leading-tight text-stone-900">{recipe.name}</h2>
                  <p className="mt-2 text-sm font-medium text-stone-600">
                    Rinde {recipe.servings} porciones · {prepTypeLabels[recipe.prepType]}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-stone-200 pt-4 text-sm">
                    <span className="text-stone-600">
                      <b className="money text-stone-900">{formatMoney(recipe.costPerPortion)}</b>/porción
                    </span>
                    {recipe.estimatedMinutes && (
                      <span className="inline-flex items-center gap-1 rounded-pill bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
                        <i className="ph ph-clock text-sm" aria-hidden="true" />
                        {recipe.estimatedMinutes} min
                      </span>
                    )}
                  </div>
                </Link>
                {recipe.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {recipe.tags.map((tag) => (
                      <span key={tag} className="rounded-pill bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-600">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
