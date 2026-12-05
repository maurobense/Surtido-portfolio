import type {
  FoodCategory,
  MealDestination,
  MealType,
  PlanCadence,
  PlanStatus,
  PurchaseTiming,
  RecipePrepType,
  ShoppingListStatus,
  StorageLocation,
  Unit,
} from "@prisma/client";

export const unitLabels: Record<Unit, string> = {
  GRAM: "g",
  KILOGRAM: "kg",
  MILLILITER: "ml",
  LITER: "l",
  UNIT: "unidad",
  PACKAGE: "paquete",
  DOZEN: "docena",
};

export const categoryLabels: Record<FoodCategory, string> = {
  FRESH: "Fresco",
  FROZEN: "Congelado",
  PANTRY: "Despensa",
  DRY_GOODS: "Seco / no perecedero",
};

export const storageLabels: Record<StorageLocation, string> = {
  FRIDGE: "Heladera",
  FREEZER: "Freezer",
  PANTRY_SHELF: "Despensa",
  OTHER: "Otro",
};

export const storageZoneEmoji: Record<StorageLocation, string> = {
  FRIDGE: "🥗",
  FREEZER: "🧊",
  PANTRY_SHELF: "🥫",
  OTHER: "📦",
};

export const prepTypeLabels: Record<RecipePrepType, string> = {
  DAILY_FRESH: "Para el día",
  FREEZER_BATCH: "Para el freezer",
  BOTH: "Para el día o freezer",
};

export const planStatusLabels: Record<PlanStatus, string> = {
  PLANNING: "Planificando",
  SHOPPING: "Comprando",
  ACTIVE: "En curso",
  CLOSED: "Cerrado",
};

export const cadenceLabels: Record<PlanCadence, string> = {
  WEEKLY: "Semanal",
  BIWEEKLY: "Quincenal",
  MONTHLY: "Mensual",
};

export const cadenceDayLabels: Record<PlanCadence, string> = {
  WEEKLY: "7 días",
  BIWEEKLY: "15 días",
  MONTHLY: "30 días",
};

export const purchaseTimingLabels: Record<PurchaseTiming, string> = {
  STOCK_UP: "Compra base",
  FRESH_NOW: "Frescos de ahora",
  REFRESH_LATER: "Reposición fresca",
};

export const shoppingListStatusLabels: Record<ShoppingListStatus, string> = {
  DRAFT: "Borrador",
  ACTIVE: "Activa",
  DONE: "Completa",
};

export const mealDestinationLabels: Record<MealDestination, string> = {
  EATEN_NOW: "Comido al momento",
  FRIDGE_LEFTOVER: "Sobras en heladera",
  FREEZER_BATCH: "Tanda para el freezer",
};

export const mealTypeLabels: Record<MealType, string> = {
  BREAKFAST: "Desayuno",
  LUNCH: "Almuerzo",
  DINNER: "Cena",
};

export const mealTypeVerbLabels: Record<MealType, string> = {
  BREAKFAST: "desayunamos",
  LUNCH: "almorzamos",
  DINNER: "cenamos",
};

export const mealTypeInfinitiveLabels: Record<MealType, string> = {
  BREAKFAST: "desayunar",
  LUNCH: "almorzar",
  DINNER: "cenar",
};

export const mealTypeEmoji: Record<MealType, string> = {
  BREAKFAST: "☀️",
  LUNCH: "🍽️",
  DINNER: "🌙",
};

/** A qué comida corresponde la hora actual, para adaptar las recomendaciones del día. */
export function currentMealType(date: Date = new Date()): MealType {
  const hour = date.getHours();
  if (hour < 11) return "BREAKFAST";
  if (hour < 17) return "LUNCH";
  return "DINNER";
}

export function toNumber(value: unknown): number {
  if (value === null || value === undefined) return 0;
  return Number(value);
}

export function formatMoney(value: unknown): string {
  const n = toNumber(value);
  return "$" + n.toLocaleString("es-UY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatQuantity(value: unknown, unit: Unit): string {
  const n = toNumber(value);
  return n.toLocaleString("es-UY", { maximumFractionDigits: 3 }) + " " + unitLabels[unit];
}

export function formatPurchaseUnits(
  quantity: unknown,
  purchaseUnitQuantity: unknown,
  soldByWeight: boolean
): string | null {
  if (soldByWeight) return null;
  const total = toNumber(quantity);
  const unitQuantity = toNumber(purchaseUnitQuantity);
  if (total <= 0 || unitQuantity <= 0) return null;

  const count = Math.max(1, Math.round(total / unitQuantity));
  return count + " " + (count === 1 ? "presentación completa" : "presentaciones completas");
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "-";
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleDateString("es-UY", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function daysUntil(value: Date | string | null | undefined): number | null {
  if (!value) return null;
  const d = typeof value === "string" ? new Date(value) : value;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function monthLabel(date: Date): string {
  return date.toLocaleDateString("es-UY", { month: "long", year: "numeric" });
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}