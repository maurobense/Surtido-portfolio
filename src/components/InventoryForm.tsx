"use client";

import type { FormEvent } from "react";
import { useRef, useState, useTransition } from "react";
import { addLot, type AddLotInput } from "../app/inventario/actions";
import IngredientPicker, { type IngredientOption, type IngredientPickerValue } from "./IngredientPicker";
import { storageLabels, storageZoneEmoji } from "../../lib/format";
import type { StorageLocation } from "@prisma/client";

const storageOptions = Object.keys(storageLabels) as StorageLocation[];

function flyToZone(originEl: HTMLElement, storageLocation: StorageLocation) {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const target = document.getElementById(`zone-${storageLocation}`);
  if (!target || prefersReducedMotion) return;

  const originRect = originEl.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();

  const capsule = document.createElement("div");
  capsule.textContent = storageZoneEmoji[storageLocation];
  capsule.setAttribute("aria-hidden", "true");
  Object.assign(capsule.style, {
    position: "fixed",
    left: `${originRect.left + originRect.width / 2 - 18}px`,
    top: `${originRect.top + originRect.height / 2 - 18}px`,
    fontSize: "30px",
    lineHeight: "36px",
    zIndex: "9999",
    pointerEvents: "none",
    transition: "transform 650ms cubic-bezier(.2,.8,.2,1), opacity 650ms ease",
    transform: "translate(0, 0) scale(1)",
    opacity: "1",
  });
  document.body.appendChild(capsule);

  requestAnimationFrame(() => {
    const dx = targetRect.left + targetRect.width / 2 - (originRect.left + originRect.width / 2);
    const dy = targetRect.top + targetRect.height / 2 - (originRect.top + originRect.height / 2);
    capsule.style.transform = `translate(${dx}px, ${dy}px) scale(0.35) rotate(18deg)`;
    capsule.style.opacity = "0.1";
  });

  setTimeout(() => capsule.remove(), 700);

  target.classList.add("animate-bounce-check");
  setTimeout(() => target.classList.remove("animate-bounce-check"), 700);
}

const emptyIngredient: IngredientPickerValue = {
  ingredientId: null,
  name: "",
  category: "FRESH",
  defaultUnit: "UNIT",
  typicalShelfLifeDays: null,
};

export default function InventoryForm({ ingredients }: { ingredients: IngredientOption[] }) {
  const [ingredient, setIngredient] = useState<IngredientPickerValue>(emptyIngredient);
  const [quantity, setQuantity] = useState("");
  const [storageLocation, setStorageLocation] = useState<StorageLocation>("FRIDGE");
  const [expirationDate, setExpirationDate] = useState("");
  const [cost, setCost] = useState("");
  const [notes, setNotes] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const submitButtonRef = useRef<HTMLButtonElement>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!ingredient.name.trim()) return setError("Elegí o escribí un ingrediente.");
    const qty = Number(quantity);
    if (!qty || qty <= 0) return setError("La cantidad tiene que ser mayor a 0.");

    const input: AddLotInput = {
      ingredientId: ingredient.ingredientId,
      newIngredient: ingredient.ingredientId
        ? undefined
        : {
            name: ingredient.name,
            category: ingredient.category,
            defaultUnit: ingredient.defaultUnit,
            typicalShelfLifeDays: ingredient.typicalShelfLifeDays,
          },
      quantity: qty,
      storageLocation,
      expirationDate: expirationDate || null,
      cost: cost ? Number(cost) : null,
      notes: notes || null,
    };

    startTransition(async () => {
      try {
        await addLot(input);
        if (submitButtonRef.current) flyToZone(submitButtonRef.current, storageLocation);
        setIngredient(emptyIngredient);
        setQuantity("");
        setExpirationDate("");
        setCost("");
        setNotes("");
        setFormKey((k) => k + 1);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo guardar.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} key={formKey} className="space-y-4">
      <IngredientPicker ingredients={ingredients} value={ingredient} onChange={setIngredient} />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Cantidad</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="money h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Dónde se guarda</label>
          <select
            value={storageLocation}
            onChange={(e) => setStorageLocation(e.target.value as StorageLocation)}
            className="h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          >
            {storageOptions.map((s) => (
              <option key={s} value={s}>
                {storageLabels[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Vence el</label>
          <input
            type="date"
            value={expirationDate}
            onChange={(e) => setExpirationDate(e.target.value)}
            className="h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-stone-500">Costo</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="money h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
          />
        </div>
      </div>

      <input
        type="text"
        placeholder="Notas (opcional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="h-11 w-full rounded-sm border border-stone-300 bg-surface px-3 text-sm font-semibold shadow-sm"
      />

      {error && <p className="rounded-md bg-guindilla-100 px-4 py-3 text-sm font-bold text-guindilla-700">{error}</p>}

      <button
        ref={submitButtonRef}
        type="submit"
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-tomate-500 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-tomate-600 active:scale-[0.97] disabled:opacity-60"
      >
        <i className="ph-bold ph-check-circle text-lg" aria-hidden="true" />
        {pending ? "Guardando..." : "Agregar"}
      </button>
    </form>
  );
}
