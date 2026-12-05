import Link from "next/link";
import { listRecipes, costPerPortion } from "../../../lib/services/recipes";
import RecipeSearchGrid from "../../components/RecipeSearchGrid";

export default async function RecetasPage() {
  const recipes = await listRecipes();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="micro-label mb-2 text-tomate-600">Recetas</p>
          <h1 className="font-display text-[40px] font-semibold leading-tight text-ink">La libreta que sí calcula</h1>
          <p className="mt-2 text-base font-medium text-stone-600">Costo por porción, rendimiento y favoritos para decidir rápido.</p>
        </div>
        <Link
          href="/recetas/nueva"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-tomate-500 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-tomate-600 hover:no-underline"
        >
          <i className="ph ph-plus text-lg" aria-hidden="true" />
          Nueva receta
        </Link>
      </header>

      <RecipeSearchGrid
        recipes={recipes.map((recipe) => ({
          id: recipe.id,
          name: recipe.name,
          emoji: recipe.emoji,
          servings: recipe.servings,
          prepType: recipe.prepType,
          estimatedMinutes: recipe.estimatedMinutes,
          costPerPortion: costPerPortion(recipe),
          tags: recipe.tags,
          isFavorite: recipe.isFavorite,
        }))}
      />
    </main>
  );
}
