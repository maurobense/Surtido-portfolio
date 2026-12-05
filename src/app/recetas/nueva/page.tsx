import { listIngredients, toIngredientOptions } from "../../../../lib/services/ingredients";
import { listRecipes } from "../../../../lib/services/recipes";
import RecipeForm from "../../../components/RecipeForm";

export default async function NuevaRecetaPage() {
  const [ingredients, recipes] = await Promise.all([listIngredients(), listRecipes()]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-6">
        <p className="micro-label mb-2 text-tomate-600">Recetas</p>
        <h1 className="font-display text-[40px] font-semibold leading-tight text-ink">Nueva receta</h1>
        <p className="mt-2 text-base font-medium text-stone-600">Poné nombre, emoji, rendimiento y listo: Surtido hace las cuentas.</p>
      </header>
      <section className="rounded-lg border border-stone-200 bg-surface p-6 shadow-sm">
        <RecipeForm
          ingredients={toIngredientOptions(ingredients)}
          availableComponents={recipes.map((r) => ({ id: r.id, name: r.name, emoji: r.emoji, servings: r.servings }))}
        />
      </section>
    </main>
  );
}
