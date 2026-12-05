"use client";

import { useState, useTransition } from "react";
import { toggleRecipeFavorite } from "../../app/recetas/actions";

type RecipeFavoriteButtonProps = {
  recipeId: string;
  initialFavorite: boolean;
  recipeName: string;
};

export default function RecipeFavoriteButton({ recipeId, initialFavorite, recipeName }: RecipeFavoriteButtonProps) {
  const [favorite, setFavorite] = useState(initialFavorite);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={favorite}
      aria-label={favorite ? `Sacar ${recipeName} de favoritos` : `Marcar ${recipeName} como favorita`}
      onClick={() => {
        const next = !favorite;
        setFavorite(next);
        startTransition(async () => {
          try {
            await toggleRecipeFavorite(recipeId, next);
          } catch {
            setFavorite(!next);
          }
        });
      }}
      className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-pill bg-surface/90 text-mostaza-500 shadow-sm transition hover:bg-mostaza-100 disabled:opacity-60"
    >
      <i className={`${favorite ? "ph-fill" : "ph"} ph-star text-lg`} aria-hidden="true" />
    </button>
  );
}
