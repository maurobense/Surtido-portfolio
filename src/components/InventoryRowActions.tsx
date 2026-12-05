"use client";

import { useState, useTransition } from "react";
import { discardLot, moveLot, updateLotQuantity } from "../app/inventario/actions";
import { storageLabels, unitLabels } from "../../lib/format";
import type { StorageLocation, Unit } from "@prisma/client";

const ZONE_ORDER: StorageLocation[] = ["FRIDGE", "FREEZER", "PANTRY_SHELF", "OTHER"];

export default function InventoryRowActions({
  id,
  quantity,
  unit,
  storageLocation,
}: {
  id: string;
  quantity: number;
  unit: Unit | null;
  storageLocation: StorageLocation;
}) {
  const [mode, setMode] = useState<"idle" | "editing" | "moving">("idle");
  const [value, setValue] = useState(String(quantity));
  const [target, setTarget] = useState<StorageLocation>(
    ZONE_ORDER.find((z) => z !== storageLocation) ?? storageLocation
  );
  const [pending, startTransition] = useTransition();

  if (mode === "editing") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          min={0}
          step="0.01"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="money h-10 w-24 rounded-sm border border-stone-300 bg-surface px-2 text-xs font-semibold shadow-sm"
          autoFocus
        />
        <span className="text-xs font-bold text-stone-400">{unit ? unitLabels[unit] : ""}</span>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await updateLotQuantity(id, Number(value) || 0);
              setMode("idle");
            })
          }
          className="inline-flex min-h-10 items-center rounded-pill bg-albahaca-100 px-3 text-xs font-extrabold text-albahaca-700 hover:bg-albahaca-200"
        >
          Guardar
        </button>
        <button type="button" onClick={() => setMode("idle")} className="min-h-10 px-2 text-xs font-bold text-stone-500 hover:underline">
          Cancelar
        </button>
      </div>
    );
  }

  if (mode === "moving") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value as StorageLocation)}
          className="h-10 rounded-sm border border-stone-300 bg-surface px-2 text-xs font-semibold shadow-sm"
          autoFocus
        >
          {ZONE_ORDER.filter((z) => z !== storageLocation).map((z) => (
            <option key={z} value={z}>
              {storageLabels[z]}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await moveLot(id, target);
              setMode("idle");
            })
          }
          className="inline-flex min-h-10 items-center rounded-pill bg-albahaca-100 px-3 text-xs font-extrabold text-albahaca-700 hover:bg-albahaca-200"
        >
          Mover
        </button>
        <button type="button" onClick={() => setMode("idle")} className="min-h-10 px-2 text-xs font-bold text-stone-500 hover:underline">
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setMode("moving")}
        className="flex h-10 w-10 items-center justify-center rounded-pill bg-stone-100 text-stone-600 hover:bg-mostaza-100 hover:text-mostaza-900"
        aria-label="Mover a otra zona"
        title="Mover a otra zona"
      >
        <i className="ph ph-arrows-left-right text-base" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setMode("editing")}
        className="flex h-10 w-10 items-center justify-center rounded-pill bg-stone-100 text-stone-600 hover:bg-tomate-100 hover:text-tomate-700"
        aria-label="Editar cantidad"
      >
        <i className="ph ph-pencil-simple text-base" aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => discardLot(id))}
        className="flex h-10 w-10 items-center justify-center rounded-pill bg-guindilla-100 text-guindilla-700 hover:bg-guindilla-200 disabled:opacity-60"
        aria-label="Descartar lote"
      >
        <i className="ph ph-trash text-base" aria-hidden="true" />
      </button>
    </div>
  );
}
