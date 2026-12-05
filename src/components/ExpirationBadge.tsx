export default function ExpirationBadge({ days }: { days: number | null }) {
  if (days === null) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-pill bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-600">
        <i className="ph ph-calendar-x text-sm" aria-hidden="true" />
        sin fecha
      </span>
    );
  }

  if (days < 0) {
    const amount = Math.abs(days);
    const label = amount === 1 ? "Venció ayer" : `Venció hace ${amount} días`;
    return (
      <span className="inline-flex items-center gap-1.5 rounded-pill bg-guindilla-600 px-3 py-1.5 text-xs font-extrabold text-white">
        <i className="ph-bold ph-x-circle text-sm" aria-hidden="true" />
        {label}
      </span>
    );
  }

  if (days === 0) {
    return (
      <span className="animate-pulse-soft inline-flex items-center gap-1.5 rounded-pill bg-guindilla-100 px-3 py-1.5 text-xs font-extrabold text-guindilla-700">
        <i className="ph-bold ph-warning text-sm" aria-hidden="true" />
        Vence hoy
      </span>
    );
  }

  if (days <= 7) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-pill bg-mostaza-200 px-3 py-1.5 text-xs font-extrabold text-mostaza-900">
        <i className="ph-bold ph-clock text-sm" aria-hidden="true" />
        Vence en {days} {days === 1 ? "día" : "días"}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-pill bg-albahaca-100 px-3 py-1.5 text-xs font-extrabold text-albahaca-700">
      <i className="ph-bold ph-check-circle text-sm" aria-hidden="true" />
      Fresco
    </span>
  );
}
