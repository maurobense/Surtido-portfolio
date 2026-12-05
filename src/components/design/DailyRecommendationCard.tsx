"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { useState, useTransition } from "react";
import { logCookRecipe } from "../../app/recetas/actions";
import { formatMoney } from "../../../lib/format";

export type DailyRecipeRecommendation = {
  recipeId: string;
  name: string;
  servings: number;
  costPerPortion: number;
  reason: string;
  emoji?: string | null;
  estimatedMinutes?: number | null;
};

type DailyRecommendationCardProps = {
  suggestion: DailyRecipeRecommendation;
  kicker?: string;
};

const confetti = [
  { className: "bg-tomate-400", style: { "--fly-to": "translate(-38px,-46px)" } },
  { className: "bg-mostaza-500", style: { "--fly-to": "translate(30px,-52px)" } },
  { className: "bg-albahaca-600", style: { "--fly-to": "translate(50px,-14px)" } },
  { className: "bg-tomate-500", style: { "--fly-to": "translate(-52px,4px)" } },
  { className: "bg-mostaza-400", style: { "--fly-to": "translate(4px,-58px)" } },
] as const;

export default function DailyRecommendationCard({ suggestion, kicker = "Tu recomendación de hoy" }: DailyRecommendationCardProps) {
  const [pending, startTransition] = useTransition();
  const [cooked, setCooked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleCook() {
    setError(null);
    startTransition(async () => {
      try {
        await logCookRecipe({
          recipeId: suggestion.recipeId,
          portionsMade: suggestion.servings,
          portionsEatenNow: Math.min(2, suggestion.servings),
          destination: "FRIDGE_LEFTOVER",
        });
        setCooked(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No pudimos guardar la comida.");
      }
    });
  }

  if (cooked) {
    return (
      <section className="relative overflow-hidden rounded-lg border border-albahaca-300 bg-albahaca-100 p-7 shadow-glow-albahaca">
        <div className="absolute left-9 top-8 h-0 w-0" aria-hidden="true">
          {confetti.map((dot, index) => (
            <span
              key={index}
              className={`animate-confetti absolute h-1.5 w-1.5 rounded-full ${dot.className}`}
              style={{ ...dot.style, animationDelay: `${index * 35}ms` } as CSSProperties}
            />
          ))}
        </div>
        <div className="flex items-center gap-4">
          <div className="animate-bounce-check flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full bg-albahaca-500 text-white">
            <i className="ph-bold ph-check text-[26px]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-albahaca-800">¡Cocinado, crack!</h2>
            <p className="text-sm font-semibold text-albahaca-700">{suggestion.name} sumó a tu racha.</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href={`/recetas/${suggestion.recipeId}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-white/70 px-4 text-sm font-bold text-albahaca-800 hover:no-underline"
          >
            <i className="ph ph-book-open text-base" aria-hidden="true" />
            Ver receta
          </Link>
          <button
            type="button"
            onClick={() => setCooked(false)}
            className="min-h-11 rounded-pill px-4 text-sm font-bold text-albahaca-700 underline-offset-4 hover:underline"
          >
            volver a la tarjeta
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-stone-200 bg-surface p-7 shadow-md">
      <div className="mb-4 flex items-start justify-between gap-3">
        <span className="micro-label text-tomate-600">{kicker}</span>
        {suggestion.estimatedMinutes && (
          <span className="inline-flex items-center gap-1 rounded-pill bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
            <i className="ph ph-clock text-[13px]" aria-hidden="true" />
            {suggestion.estimatedMinutes} min
          </span>
        )}
      </div>

      <div className="mb-5 flex items-center gap-4">
        <div className="text-[52px] leading-none" aria-hidden="true">
          {suggestion.emoji ?? "🍲"}
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-semibold leading-tight text-ink">{suggestion.name}</h2>
          <p className="mt-1 text-sm font-medium text-stone-600">{suggestion.reason}</p>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 rounded-md bg-stone-100 p-4">
        <div>
          <p className="mb-1 text-xs font-semibold text-stone-500">Costo/porción</p>
          <p className="money text-base font-extrabold text-stone-900">{formatMoney(suggestion.costPerPortion)}</p>
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold text-stone-500">Rendimiento</p>
          <p className="text-base font-extrabold text-stone-900">{suggestion.servings} porciones</p>
        </div>
      </div>

      {error && (
        <div className="animate-toast-in mb-4 flex items-center justify-between gap-3 rounded-md bg-guindilla-100 px-4 py-3 text-sm font-bold text-guindilla-700">
          <span>{error}</span>
          <button type="button" onClick={handleCook} className="min-h-11 underline underline-offset-4">
            reintentar
          </button>
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={handleCook}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-tomate-500 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-tomate-600 active:scale-[0.97] disabled:opacity-60"
        >
          <i className="ph-bold ph-check-circle text-lg" aria-hidden="true" />
          {pending ? "Guardando..." : "Marcar como cocinado"}
        </button>
        <Link
          href={`/recetas/${suggestion.recipeId}`}
          aria-label={`Ver receta de ${suggestion.name}`}
          className="flex h-12 w-12 flex-none items-center justify-center rounded-md bg-stone-100 text-stone-700 transition hover:bg-tomate-100 hover:text-tomate-700 hover:no-underline"
        >
          <i className="ph ph-book-open text-xl" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
