import Link from "next/link";
import { getDailyRecommendations, type CookSuggestion } from "../../lib/recommendations/scoring";
import { getPlanForMonth } from "../../lib/services/monthlyPlan";
import { getMonthSpend } from "../../lib/services/budget";
import { getHomeCookedStreak, getNoDeliveryStreak } from "../../lib/services/streaks";
import { getTodayDeliveryLog } from "../../lib/services/deliveryLog";
import {
  formatMoney,
  mealTypeEmoji,
  mealTypeInfinitiveLabels,
  mealTypeLabels,
  mealTypeVerbLabels,
  startOfMonth,
} from "../../lib/format";
import Canasto from "../components/design/Canasto";
import DailyRecommendationCard from "../components/design/DailyRecommendationCard";
import StreakBadge from "../components/design/StreakBadge";
import DeliveryToggle from "../components/design/DeliveryToggle";
import EatTodayRow from "../components/EatTodayRow";
import ExpirationBadge from "../components/ExpirationBadge";

function SuggestionList({ title, suggestions }: { title: string; suggestions: CookSuggestion[] }) {
  return (
    <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
      <h2 className="font-display text-xl font-semibold text-stone-900">{title}</h2>
      {suggestions.length === 0 ? (
        <p className="mt-2 text-sm font-medium text-stone-500">Hoy no aparece una candidata fuerte por acá.</p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-200">
          {suggestions.map((s) => (
            <li key={s.recipeId} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <Link href={`/recetas/${s.recipeId}`} className="font-display text-lg font-semibold text-stone-900">
                  {s.emoji ? <span aria-hidden="true">{s.emoji} </span> : null}
                  {s.name}
                </Link>
                <p className="text-sm font-medium text-stone-600">{s.reason}</p>
              </div>
              <span className="money whitespace-nowrap rounded-pill bg-albahaca-100 px-3 py-1.5 text-sm font-extrabold text-albahaca-700">
                {formatMoney(s.costPerPortion)}/porción
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function HoyPage() {
  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);

  const [recs, plan, spent, noDeliveryStreak, homeCookedStreak, todayDeliveryLog] = await Promise.all([
    getDailyRecommendations(),
    getPlanForMonth(monthStart),
    getMonthSpend(monthStart, monthEnd),
    getNoDeliveryStreak(),
    getHomeCookedStreak(),
    getTodayDeliveryLog(),
  ]);

  const budget = plan ? Number(plan.budgetAmount) : 0;
  const remaining = budget - spent;
  const daysInMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
  const remainingDays = daysInMonth - today.getDate() + 1;
  const dailyAllowance = remaining > 0 ? remaining / remainingDays : 0;
  const dailyPick = recs.cookFresh[0] ?? recs.cookFreezer[0] ?? null;
  const otherFresh = dailyPick?.recipeId === recs.cookFresh[0]?.recipeId ? recs.cookFresh.slice(1) : recs.cookFresh;
  const otherFreezer = dailyPick?.recipeId === recs.cookFreezer[0]?.recipeId ? recs.cookFreezer.slice(1) : recs.cookFreezer;
  const mealVerb = mealTypeVerbLabels[recs.mealTypeNow];
  const mealLabel = mealTypeLabels[recs.mealTypeNow];
  const mealEmoji = mealTypeEmoji[recs.mealTypeNow];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="micro-label mb-2 text-tomate-600">
            {mealEmoji} {today.toLocaleDateString("es-UY", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="font-display text-[40px] font-semibold leading-tight text-ink">¿Qué {mealVerb} hoy?</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-stone-600">
            Abrís, elegís, cocinás. La heladera deja de ser un misterio con frío.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StreakBadge streak={noDeliveryStreak} kind="delivery" />
          <StreakBadge streak={homeCookedStreak} kind="homeCooked" />
          <DeliveryToggle todayLogId={todayDeliveryLog?.id ?? null} />
        </div>
      </header>

      {budget > 0 ? (
        <section className="mb-6 rounded-lg border border-stone-200 bg-surface p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-stone-900">Presupuesto del mes</p>
              <p className="money text-sm font-medium text-stone-600">
                {formatMoney(spent)} gastados de {formatMoney(budget)}
              </p>
            </div>
            <span
              className={`money inline-flex min-h-11 items-center rounded-pill px-4 text-sm font-extrabold ${
                remaining < 0 ? "bg-guindilla-100 text-guindilla-700" : "bg-albahaca-100 text-albahaca-700"
              }`}
            >
              {remaining >= 0 ? `~${formatMoney(dailyAllowance)}/día te quedan` : `te pasaste ${formatMoney(-remaining)}`}
            </span>
          </div>
        </section>
      ) : (
        <section className="mb-6 rounded-lg border border-mostaza-300 bg-mostaza-100 p-4 text-sm font-bold text-mostaza-900">
          Todavía no configuraste un presupuesto para este mes. {" "}
          <Link href="/surtido" className="underline underline-offset-4">
            Configurarlo
          </Link>
          .
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <div className="space-y-6">
          {dailyPick ? (
            <DailyRecommendationCard suggestion={dailyPick} kicker={`Tu ${mealLabel.toLowerCase()} de hoy`} />
          ) : (
            <section className="rounded-lg border border-stone-200 bg-surface p-8 shadow-sm">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <Canasto variant="encouraging" size="md" />
                <div>
                  <p className="micro-label mb-2 text-stone-500">Tu {mealLabel.toLowerCase()} de hoy</p>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">No tengo una receta redonda todavía</h2>
                  <p className="mt-2 max-w-xl text-sm font-medium text-stone-600">
                    Cargá ingredientes o etiquetá una receta para {mealLabel.toLowerCase()} y mañana esto sale con más puntería.
                  </p>
                  <Link
                    href="/recetas/nueva"
                    className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-pill bg-tomate-500 px-4 text-sm font-extrabold text-white hover:bg-tomate-600 hover:no-underline"
                  >
                    <i className="ph ph-plus text-base" aria-hidden="true" />
                    Agregar receta
                  </Link>
                </div>
              </div>
            </section>
          )}

          <SuggestionList title={`Más ideas para ${mealTypeInfinitiveLabels[recs.mealTypeNow]}`} suggestions={otherFresh} />
          <SuggestionList title="Qué cocinar para el freezer" suggestions={otherFreezer} />
        </div>

        <aside className="space-y-6">
          {recs.expiringSoon.length > 0 && (
            <section className="rounded-lg border border-guindilla-200 bg-guindilla-100 p-5">
              <h2 className="font-display text-xl font-semibold text-guindilla-900">Por vencer</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {recs.expiringSoon.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 rounded-pill bg-surface px-3 py-2 text-sm font-bold text-stone-800 shadow-sm">
                    {item.label}
                    <ExpirationBadge days={item.daysUntilExpiration} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-stone-900">Qué comer hoy de lo que ya tenés</h2>
            {recs.eatToday.length === 0 && (
              <p className="mt-2 text-sm font-medium text-stone-500">No hay lotes preparados en la heladera o freezer todavía.</p>
            )}
            <ul className="mt-3 divide-y divide-stone-200">
              {recs.eatToday.slice(0, 5).map((item) => (
                <EatTodayRow
                  key={item.inventoryItemId}
                  inventoryItemId={item.inventoryItemId}
                  label={item.label}
                  quantity={item.quantity}
                  reason={item.reason}
                />
              ))}
            </ul>
          </section>

          {recs.cookFreshPartial.length > 0 && (
            <section className="rounded-lg border border-stone-200 bg-surface p-5 shadow-sm">
              <h2 className="font-display text-lg font-semibold text-stone-900">Te falta poco para estas</h2>
              <ul className="mt-3 space-y-3">
                {recs.cookFreshPartial.map((s) => (
                  <li key={s.recipeId} className="rounded-md border border-stone-200 bg-stone-50 p-3">
                    <Link href={`/recetas/${s.recipeId}`} className="flex items-center gap-2 hover:no-underline">
                      <span className="text-2xl leading-none" aria-hidden="true">
                        {s.emoji ?? "🍲"}
                      </span>
                      <span className="min-w-0 flex-1 font-display text-base font-semibold leading-tight text-stone-900">
                        {s.name}
                      </span>
                      <span className="money whitespace-nowrap rounded-pill bg-mostaza-100 px-2.5 py-1 text-xs font-extrabold text-mostaza-900">
                        {Math.round(s.stockCoverage * 100)}% listo
                      </span>
                    </Link>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {s.missingIngredients.map((ing) => (
                        <span
                          key={ing}
                          className="inline-flex items-center gap-1 rounded-pill bg-guindilla-100 px-2.5 py-1 text-xs font-bold text-guindilla-700"
                        >
                          <i className="ph ph-plus-circle text-[11px]" aria-hidden="true" />
                          {ing}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
