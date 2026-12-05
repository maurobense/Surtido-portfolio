import type { StreakResult } from "../../../lib/services/streaks";

type StreakBadgeProps = {
  streak: StreakResult;
  kind: "delivery" | "homeCooked";
};

function daysLabel(days: number) {
  return `${days} ${days === 1 ? "día" : "días"}`;
}

export default function StreakBadge({ streak, kind }: StreakBadgeProps) {
  const isDelivery = kind === "delivery";
  const icon = isDelivery ? "ph-flame" : "ph-cooking-pot";
  const activeColors = isDelivery ? "bg-tomate-100 text-tomate-700" : "bg-albahaca-100 text-albahaca-700";

  if (streak.status === "empty") {
    return (
      <span className="inline-flex min-h-11 items-center gap-2 rounded-pill border-2 border-dashed border-stone-300 bg-stone-100 px-4 text-[13.5px] font-bold text-stone-600">
        <i className={`ph ${icon} text-base`} aria-hidden="true" />
        Arrancá tu racha
      </span>
    );
  }

  if (streak.status === "broken") {
    return (
      <span className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-stone-100 px-4 text-[13.5px] font-bold text-stone-600">
        <i className="ph ph-arrow-clockwise text-base" aria-hidden="true" />
        Se cortó en {daysLabel(streak.brokenAt ?? 0)}, dale de nuevo
      </span>
    );
  }

  if (streak.status === "milestone") {
    return (
      <span className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-gradient-to-br from-tomate-400 to-mostaza-400 px-4 text-[13.5px] font-bold text-white shadow-glow-tomate">
        <i className={`ph-bold ${icon} animate-flame text-base`} aria-hidden="true" />
        {daysLabel(streak.current)} {isDelivery ? "sin pedir" : "cocinando"} - ¡tu récord!
      </span>
    );
  }

  return (
    <span className={`inline-flex min-h-11 items-center gap-2 rounded-pill px-4 text-[13.5px] font-bold ${activeColors}`}>
      <i className={`ph-bold ${icon} text-base`} aria-hidden="true" />
      {daysLabel(streak.current)} {isDelivery ? "sin pedir" : "cocinando en casa"}
    </span>
  );
}
