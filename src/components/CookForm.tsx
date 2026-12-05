"use client";

import type { CSSProperties, FormEvent } from "react";
import { useState, useTransition } from "react";
import { logCookRecipe } from "../app/recetas/actions";
import { formatQuantity, mealDestinationLabels } from "../../lib/format";
import type { MealDestination, Unit } from "@prisma/client";

const destinationOptions = Object.keys(mealDestinationLabels) as MealDestination[];
const confetti = [
  { className: "bg-tomate-400", style: { "--fly-to": "translate(-32px,-38px)" } },
  { className: "bg-mostaza-500", style: { "--fly-to": "translate(26px,-42px)" } },
  { className: "bg-albahaca-600", style: { "--fly-to": "translate(42px,-10px)" } },
  { className: "bg-tomate-500", style: { "--fly-to": "translate(-42px,4px)" } },
  { className: "bg-mostaza-400", style: { "--fly-to": "translate(4px,-48px)" } },
] as const;

export interface CookFormIngredient {
  name: string;
  quantity: number;
  unit: Unit;
}

export interface CookFormComponent {
  name: string;
  portionsNeeded: number;
  availablePortions: number;
}

export interface CookFormSubstitutionChoice {
  substitutionGroup: string;
  options: { ingredientId: string; name: string; available: number }[];
}

export default function CookForm({
  recipeId,
  servings,
  ingredients,
  components = [],
  substitutionChoices = [],
}: {
  recipeId: string;
  servings: number;
  ingredients: CookFormIngredient[];
  components?: CookFormComponent[];
  substitutionChoices?: CookFormSubstitutionChoice[];
}) {
  const [days, setDays] = useState("1");
  const [people, setPeople] = useState("1");
  const [portionsMade, setPortionsMade] = useState(String(servings));
  const [portionsEatenNow, setPortionsEatenNow] = useState(String(Math.min(2, servings)));
  const [destination, setDestination] = useState<MealDestination>("FRIDGE_LEFTOVER");
  const [ingredientChoices, setIngredientChoices] = useState<Record<string, string>>(() =>
    Object.fromEntries(substitutionChoices.map((c) => [c.substitutionGroup, c.options[0].ingredientId]))
  );
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const madeNumber = Number(portionsMade) || 0;
  const scale = servings > 0 ? madeNumber / servings : 0;

  function applyDaysAndPeople(nextDays: string, nextPeople: string) {
    setDays(nextDays);
    setPeople(nextPeople);
    const d = Number(nextDays) || 0;
    const p = Number(nextPeople) || 0;
    if (d > 0 && p > 0) {
      const suggested = d * p;
      setPortionsMade(String(suggested));
      setPortionsEatenNow(String(Math.min(portionsEatenNowFor(suggested), suggested)));
    }
  }

  function portionsEatenNowFor(made: number) {
    return Math.min(2, made);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const made = Number(portionsMade);
    const eaten = Number(portionsEatenNow);
    if (!made || made <= 0) return setError("Las porciones hechas tienen que ser mayores a 0.");
    if (eaten < 0 || eaten > made) return setError("Las porciones comidas no pueden ser más que las hechas.");

    startTransition(async () => {
      try {
        await logCookRecipe({
          recipeId,
          portionsMade: made,
          portionsEatenNow: eaten,
          destination,
          ingredientOverrides: ingredientChoices,
        });
        setDone(true);
        setTimeout(() => setDone(false), 3200);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo registrar.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-md bg-stone-100 p-4">
        <p className="mb-2 text-xs font-bold text-stone-500">
          ¿Para cuántos días querés que rinda? (calculadora rápida, ajustá abajo si prefiere)
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-500">Días</label>
            <input
              type="number"
              min={1}
              value={days}
              onChange={(e) => applyDaysAndPeople(e.target.value, people)}
              className="money h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-500">Personas</label>
            <input
              type="number"
              min={1}
              value={people}
              onChange={(e) => applyDaysAndPeople(days, e.target.value)}
              className="money h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col">
          <label className="mb-1 flex min-h-[2rem] items-end text-xs font-bold text-stone-500">Porciones que hiciste</label>
          <input
            type="number"
            min={1}
            value={portionsMade}
            onChange={(e) => setPortionsMade(e.target.value)}
            className="money h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
        <div className="flex flex-col">
          <label className="mb-1 flex min-h-[2rem] items-end text-xs font-bold text-stone-500">Porciones que comés ahora</label>
          <input
            type="number"
            min={0}
            value={portionsEatenNow}
            onChange={(e) => setPortionsEatenNow(e.target.value)}
            className="money h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
      </div>

      {ingredients.length > 0 && (
        <div className="rounded-md border border-stone-200 p-4">
          <p className="mb-2 text-xs font-bold text-stone-500">Vas a usar del inventario:</p>
          <ul className="space-y-1">
            {ingredients.map((ing) => (
              <li key={ing.name} className="flex items-center justify-between text-sm">
                <span className="font-bold text-stone-800">{ing.name}</span>
                <span className="money font-semibold text-stone-600">
                  {formatQuantity(ing.quantity * scale, ing.unit)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {substitutionChoices.length > 0 && (
        <div className="space-y-3 rounded-md border border-mostaza-300 bg-mostaza-50 p-4">
          {substitutionChoices.map((choice) => (
            <div key={choice.substitutionGroup}>
              <label className="mb-1 block text-xs font-bold text-stone-600">
                Tenés más de un {choice.substitutionGroup} en stock, ¿cuál usás?
              </label>
              <select
                value={ingredientChoices[choice.substitutionGroup]}
                onChange={(e) =>
                  setIngredientChoices((prev) => ({ ...prev, [choice.substitutionGroup]: e.target.value }))
                }
                className="h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
              >
                {choice.options.map((opt) => (
                  <option key={opt.ingredientId} value={opt.ingredientId}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {components.length > 0 && (
        <div className="rounded-md border border-stone-200 p-4">
          <p className="mb-2 text-xs font-bold text-stone-500">Vas a usar de lotes preparados:</p>
          <ul className="space-y-1">
            {components.map((c) => {
              const needed = c.portionsNeeded * scale;
              const enough = c.availablePortions >= needed;
              return (
                <li key={c.name} className="flex items-center justify-between text-sm">
                  <span className="font-bold text-stone-800">{c.name}</span>
                  <span className={`money font-semibold ${enough ? "text-stone-600" : "text-guindilla-700"}`}>
                    {needed.toLocaleString("es-UY", { maximumFractionDigits: 1 })} porciones
                    {!enough && ` (tenés ${c.availablePortions})`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-bold text-stone-500">El resto va a...</label>
        <select
          value={destination}
          onChange={(e) => setDestination(e.target.value as MealDestination)}
          className="h-12 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
        >
          {destinationOptions.map((d) => (
            <option key={d} value={d}>
              {mealDestinationLabels[d]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="animate-toast-in flex items-center justify-between gap-3 rounded-md bg-guindilla-100 px-4 py-3 text-sm font-bold text-guindilla-700">
          <span>{error}</span>
          <button type="submit" className="min-h-11 underline underline-offset-4">
            reintentar
          </button>
        </div>
      )}

      {done && (
        <div className="relative overflow-hidden rounded-md border border-albahaca-300 bg-albahaca-100 px-4 py-3 text-albahaca-800 shadow-sm">
          <div className="absolute left-8 top-5 h-0 w-0" aria-hidden="true">
            {confetti.map((dot, index) => (
              <span
                key={index}
                className={`animate-confetti absolute h-1.5 w-1.5 rounded-full ${dot.className}`}
                style={{ ...dot.style, animationDelay: `${index * 35}ms` } as CSSProperties}
              />
            ))}
          </div>
          <div className="flex items-center gap-3">
            <span className="animate-bounce-check flex h-10 w-10 flex-none items-center justify-center rounded-full bg-albahaca-500 text-white">
              <i className="ph-bold ph-check text-xl" aria-hidden="true" />
            </span>
            <span className="text-sm font-extrabold">Listo, se actualizó el stock y sumó a tu racha.</span>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-tomate-500 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-tomate-600 active:scale-[0.97] disabled:opacity-60"
      >
        <i className="ph-bold ph-check-circle text-lg" aria-hidden="true" />
        {pending ? "Guardando..." : "Marcar como cocinado"}
      </button>
    </form>
  );
}
