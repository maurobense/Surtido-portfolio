import Link from "next/link";
import { notFound } from "next/navigation";
import { getRecipe, costPerPortion, listRecipes } from "../../../../lib/services/recipes";
import { listIngredients, toIngredientOptions } from "../../../../lib/services/ingredients";
import { getPreparedBatchTotalsBySourceRecipe } from "../../../../lib/services/inventory";
import { getSubstitutionChoices } from "../../../../lib/services/mealLog";
import { formatMoney, formatQuantity, mealTypeLabels, prepTypeLabels } from "../../../../lib/format";
import RecipeForm from "../../../components/RecipeForm";
import CookForm from "../../../components/CookForm";
import RecipeFavoriteButton from "../../../components/design/RecipeFavoriteButton";
import { removeRecipe } from "../actions";

export default async function RecetaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [recipe, ingredients, recipes, preparedTotals] = await Promise.all([
    getRecipe(id),
    listIngredients(),
    listRecipes(),
    getPreparedBatchTotalsBySourceRecipe(),
  ]);
  if (!recipe) notFound();
  const substitutionChoices = await getSubstitutionChoices(recipe.id);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className="relative rounded-lg border border-stone-200 bg-surface p-6 shadow-sm">
            <RecipeFavoriteButton recipeId={recipe.id} initialFavorite={recipe.isFavorite} recipeName={recipe.name} />
            <div className="mb-4 text-[56px] leading-none" aria-hidden="true">
              {recipe.emoji ?? "🍲"}
            </div>
            <h1 className="max-w-2xl pr-12 font-display text-[40px] font-semibold leading-tight text-ink">{recipe.name}</h1>
            <p className="money mt-3 text-sm font-bold text-stone-600">
              Rinde {recipe.servings} porciones · {prepTypeLabels[recipe.prepType]} · {formatMoney(costPerPortion(recipe))}/porción
              {recipe.timesCooked > 0 && <> · cocinada {recipe.timesCooked} veces</>}
            </p>
            {(recipe.mealTypes.length > 0 || recipe.tags.length > 0) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {recipe.mealTypes.map((type) => (
                  <span key={type} className="rounded-pill bg-tomate-100 px-3 py-1 text-xs font-bold text-tomate-700">
                    {mealTypeLabels[type]}
                  </span>
                ))}
                {recipe.tags.map((tag) => (
                  <span key={tag} className="rounded-pill bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-stone-200 bg-surface p-6 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-stone-900">Ingredientes</h2>
            <ul className="mt-3 divide-y divide-stone-200 text-sm">
              {recipe.ingredients.map((ri) => (
                <li key={ri.id} className="flex justify-between gap-4 py-3">
                  <span className="font-bold text-stone-800">{ri.ingredient.name}</span>
                  <span className="money text-stone-600">{formatQuantity(ri.quantity, ri.ingredient.defaultUnit)}</span>
                </li>
              ))}
            </ul>
          </section>

          {recipe.components.length > 0 && (
            <section className="rounded-lg border border-stone-200 bg-surface p-6 shadow-sm">
              <h2 className="font-display text-xl font-semibold text-stone-900">Componentes de lote preparado</h2>
              <ul className="mt-3 divide-y divide-stone-200 text-sm">
                {recipe.components.map((c) => {
                  const available = preparedTotals.get(c.componentRecipeId) ?? 0;
                  const enough = available >= c.portionsNeeded;
                  return (
                    <li key={c.id} className="flex items-center justify-between gap-4 py-3">
                      <Link href={`/recetas/${c.componentRecipeId}`} className="font-bold text-stone-800">
                        {c.componentRecipe.emoji ? <span aria-hidden="true">{c.componentRecipe.emoji} </span> : null}
                        {c.componentRecipe.name}
                      </Link>
                      <span
                        className={`money rounded-pill px-2.5 py-1 text-xs font-extrabold ${
                          enough ? "bg-albahaca-100 text-albahaca-700" : "bg-guindilla-100 text-guindilla-700"
                        }`}
                      >
                        {c.portionsNeeded} porciones · tenés {available}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {recipe.usedAsComponentIn.length > 0 && (
            <section className="rounded-lg border border-stone-200 bg-surface p-6 shadow-sm">
              <h2 className="font-display text-xl font-semibold text-stone-900">Se puede usar para armar</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {recipe.usedAsComponentIn.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/recetas/${c.recipeId}`}
                      className="inline-flex items-center gap-1.5 rounded-pill bg-stone-100 px-3 py-1.5 text-sm font-bold text-stone-700 hover:bg-tomate-100 hover:text-tomate-700 hover:no-underline"
                    >
                      {c.recipe.emoji ? <span aria-hidden="true">{c.recipe.emoji}</span> : null}
                      {c.recipe.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {recipe.instructions && (
            <section className="rounded-lg border border-stone-200 bg-surface p-6 shadow-sm">
              <h2 className="font-display text-xl font-semibold text-stone-900">Instrucciones</h2>
              <p className="mt-3 whitespace-pre-line text-sm font-medium text-stone-700">{recipe.instructions}</p>
            </section>
          )}

          <details className="rounded-lg border border-stone-200 bg-surface p-6 shadow-sm">
            <summary className="cursor-pointer font-display text-xl font-semibold text-stone-900">Editar receta</summary>
            <div className="mt-5">
              <RecipeForm
                ingredients={toIngredientOptions(ingredients)}
                availableComponents={recipes
                  .filter((r) => r.id !== recipe.id)
                  .map((r) => ({ id: r.id, name: r.name, emoji: r.emoji, servings: r.servings }))}
                initial={{
                  id: recipe.id,
                  name: recipe.name,
                  emoji: recipe.emoji,
                  servings: recipe.servings,
                  prepType: recipe.prepType,
                  tags: recipe.tags,
                  instructions: recipe.instructions ?? "",
                  estimatedMinutes: recipe.estimatedMinutes,
                  mealTypes: recipe.mealTypes,
                  ingredients: recipe.ingredients.map((ri) => ({
                    ingredientId: ri.ingredientId,
                    name: ri.ingredient.name,
                    category: ri.ingredient.category,
                    defaultUnit: ri.ingredient.defaultUnit,
                    quantity: Number(ri.quantity),
                  })),
                  components: recipe.components.map((c) => ({
                    componentRecipeId: c.componentRecipeId,
                    portionsNeeded: c.portionsNeeded,
                  })),
                }}
              />
            </div>
            <form action={removeRecipe.bind(null, recipe.id)} className="mt-5 border-t border-stone-200 pt-5">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-guindilla-100 px-4 text-sm font-extrabold text-guindilla-700 hover:bg-guindilla-200"
              >
                <i className="ph ph-trash text-base" aria-hidden="true" />
                Eliminar receta
              </button>
            </form>
          </details>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-lg border border-stone-200 bg-surface p-6 shadow-md">
            <h2 className="font-display text-xl font-semibold text-stone-900">Registrar que la cocinaste</h2>
            <p className="mt-1 text-sm font-medium text-stone-600">Descuenta stock, crea sobras si corresponde y alimenta la racha.</p>
            <div className="mt-5">
              <CookForm
                recipeId={recipe.id}
                servings={recipe.servings}
                ingredients={recipe.ingredients.map((ri) => ({
                  name: ri.ingredient.name,
                  quantity: Number(ri.quantity),
                  unit: ri.ingredient.defaultUnit,
                }))}
                components={recipe.components.map((c) => ({
                  name: c.componentRecipe.name,
                  portionsNeeded: c.portionsNeeded,
                  availablePortions: preparedTotals.get(c.componentRecipeId) ?? 0,
                }))}
                substitutionChoices={substitutionChoices}
              />
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
