import { listMealLogHistory } from "../../../lib/services/mealLog";
import { listDiscardedInventory } from "../../../lib/services/inventory";
import { getHomeCookedStreak, getNoDeliveryStreak } from "../../../lib/services/streaks";
import { mealDestinationLabels } from "../../../lib/format";
import Canasto from "../../components/design/Canasto";
import StreakBadge from "../../components/design/StreakBadge";

export default async function HistorialPage() {
  const [mealLogs, discarded, noDeliveryStreak, homeCookedStreak] = await Promise.all([
    listMealLogHistory(60),
    listDiscardedInventory(30),
    getNoDeliveryStreak(),
    getHomeCookedStreak(),
  ]);

  const isEmpty = mealLogs.length === 0 && discarded.length === 0;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="micro-label mb-2 text-tomate-600">Historial</p>
          <h1 className="font-display text-[40px] font-semibold leading-tight text-ink">La prueba de que venís cocinando</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-stone-600">Comidas registradas, descartes y rachas sin convertirlo en examen.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StreakBadge streak={noDeliveryStreak} kind="delivery" />
          <StreakBadge streak={homeCookedStreak} kind="homeCooked" />
        </div>
      </header>

      {isEmpty ? (
        <section className="rounded-lg border border-stone-200 bg-surface p-8 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Canasto variant="happy" size="md" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-stone-900">Todavía no hay historial</h2>
              <p className="mt-2 text-sm font-medium text-stone-600">Marcá una comida como cocinada o comida y acá aparece la película.</p>
            </div>
          </div>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-stone-900">Comidas registradas</h2>
            {mealLogs.length === 0 && <p className="mt-2 text-sm font-medium text-stone-500">Todavía no registraste ninguna comida.</p>}
            <ul className="mt-3 divide-y divide-stone-200 text-sm">
              {mealLogs.map((log) => (
                <li key={log.id} className="flex justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <span className="font-display text-lg font-semibold leading-tight text-stone-900">
                      {log.recipe?.emoji ? <span aria-hidden="true">{log.recipe.emoji} </span> : null}
                      {log.recipe?.name ?? "Comida sin receta"}
                    </span>
                    <span className="block text-xs font-bold text-stone-500">{mealDestinationLabels[log.destination]}</span>
                  </div>
                  <div className="money text-right text-xs font-bold text-stone-500">
                    <div>{new Date(log.date).toLocaleDateString("es-UY")}</div>
                    <div>
                      {log.portionsMade > 0 ? `${log.portionsMade} hechas, ` : ""}
                      {log.portionsEatenNow} comidas
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-stone-900">Descartado</h2>
            {discarded.length === 0 && <p className="mt-2 text-sm font-medium text-stone-500">Sin items descartados.</p>}
            <ul className="mt-3 divide-y divide-stone-200 text-sm">
              {discarded.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-3">
                  <span className="font-bold text-stone-900">{item.ingredient?.name ?? item.sourceRecipe?.name ?? "Item"}</span>
                  <span className="money text-xs font-bold text-stone-500">{new Date(item.createdAt).toLocaleDateString("es-UY")}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}
