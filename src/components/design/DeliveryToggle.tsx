"use client";

import { useState, useTransition } from "react";
import { logDeliveryTodayAction, undoDeliveryTodayAction } from "../../app/actions";

export default function DeliveryToggle({ todayLogId }: { todayLogId: string | null }) {
  const [pending, startTransition] = useTransition();
  const [loggedId, setLoggedId] = useState(todayLogId);

  if (loggedId) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await undoDeliveryTodayAction(loggedId);
            setLoggedId(null);
          })
        }
        className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-guindilla-100 px-4 text-xs font-bold text-guindilla-700 hover:bg-guindilla-200"
      >
        <i className="ph ph-moped text-base" aria-hidden="true" />
        Pediste delivery hoy · deshacer
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const id = await logDeliveryTodayAction();
          setLoggedId(id);
        })
      }
      className="inline-flex min-h-11 items-center gap-2 rounded-pill px-4 text-xs font-bold text-stone-400 underline-offset-4 hover:text-stone-600 hover:underline"
    >
      ¿Pediste delivery hoy? contalo
    </button>
  );
}
