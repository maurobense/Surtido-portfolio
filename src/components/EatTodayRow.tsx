"use client";

import type { CSSProperties } from "react";
import { useState, useTransition } from "react";
import { eatFromStockAction } from "../app/actions";

const confetti = [
  { className: "bg-tomate-400", style: { "--fly-to": "translate(-24px,-30px)" } },
  { className: "bg-mostaza-500", style: { "--fly-to": "translate(20px,-34px)" } },
  { className: "bg-albahaca-600", style: { "--fly-to": "translate(32px,-8px)" } },
  { className: "bg-tomate-500", style: { "--fly-to": "translate(-34px,3px)" } },
] as const;

export default function EatTodayRow({
  inventoryItemId,
  label,
  quantity,
  reason,
}: {
  inventoryItemId: string;
  label: string;
  quantity: number;
  reason: string;
}) {
  const [portions, setPortions] = useState(String(Math.min(1, quantity)));
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <li className="relative overflow-hidden py-3 text-sm text-albahaca-800">
        <div className="absolute left-5 top-5 h-0 w-0" aria-hidden="true">
          {confetti.map((dot, index) => (
            <span
              key={index}
              className={`animate-confetti absolute h-1.5 w-1.5 rounded-full ${dot.className}`}
              style={{ ...dot.style, animationDelay: `${index * 35}ms` } as CSSProperties}
            />
          ))}
        </div>
        <div className="flex items-center gap-3 rounded-md bg-albahaca-100 px-3 py-2">
          <span className="animate-bounce-check flex h-8 w-8 flex-none items-center justify-center rounded-full bg-albahaca-500 text-white">
            <i className="ph-bold ph-check text-base" aria-hidden="true" />
          </span>
          <span className="font-extrabold">Marcado como comido: {label}</span>
        </div>
      </li>
    );
  }

  return (
    <li className="py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold leading-tight text-stone-900">{label}</p>
          <p className="text-sm font-medium text-stone-600">{reason}</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            step="0.5"
            max={quantity}
            value={portions}
            onChange={(e) => setPortions(e.target.value)}
            className="money h-11 w-20 rounded-sm border border-stone-300 bg-surface px-2 text-sm font-semibold shadow-sm"
          />
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                try {
                  setError(null);
                  await eatFromStockAction(inventoryItemId, Number(portions) || 0);
                  setDone(true);
                } catch (err) {
                  setError(err instanceof Error ? err.message : "No pudimos registrar.");
                }
              })
            }
            className="flex h-11 items-center gap-2 rounded-md bg-tomate-500 px-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-tomate-600 active:scale-[0.97] disabled:opacity-60"
          >
            <i className="ph-bold ph-check-circle text-base" aria-hidden="true" />
            {pending ? "Guardando" : "Comido"}
          </button>
        </div>
      </div>
      {error && <p className="animate-toast-in mt-2 rounded-md bg-guindilla-100 px-3 py-2 text-xs font-bold text-guindilla-700">{error}</p>}
    </li>
  );
}
