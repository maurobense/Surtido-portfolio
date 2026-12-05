import type { MealType } from "@prisma/client";
import { prisma } from "../db";
import { requireUserId } from "../auth";
import { currentMealType, startOfMonth } from "../format";
import { costPerPortion as recipeCostPerPortion } from "../services/recipes";

// Pesos del scoring: se guardan como constantes para poder ajustarlos
// fácilmente después de un par de semanas de uso real, sin tocar la lógica.
const WEIGHTS = {
  cookFresh: { stockCoverage: 0.35, expirationRescue: 0.3, cheapness: 0.15, budgetFit: 0.1, varietyPenalty: 0.1 },
  cookFreezer: { stockCoverage: 0.3, expirationRescue: 0.25, freezerStockLow: 0.25, yield: 0.1, budgetFit: 0.1 },
  eatToday: { urgency: 0.7, readiness: 0.3 },
};

const FULL_COVERAGE_GATE = 0.7;
const PARTIAL_COVERAGE_GATE = 0.4;
const VARIETY_WINDOW_DAYS = 14;
const URGENCY_WINDOW_DAYS = 7;

function clamp(n: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, n));
}

function daysUntil(date: Date | null): number | null {
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function urgencyFromDate(date: Date | null): number {
  const d = daysUntil(date);
  if (d === null) return 0;
  return clamp(1 - d / URGENCY_WINDOW_DAYS);
}

export interface EatTodaySuggestion {
  inventoryItemId: string;
  label: string;
  quantity: number;
  expirationDate: Date | null;
  daysUntilExpiration: number | null;
  score: number;
  reason: string;
}
export interface CookSuggestion {
  recipeId: string;
  name: string;
  servings: number;
  costPerPortion: number;
  stockCoverage: number;
  missingIngredients: string[];
  score: number;
  reason: string;
  emoji: string | null;
  estimatedMinutes: number | null;
}

export interface DailyRecommendations {
  mealTypeNow: MealType;
  eatToday: EatTodaySuggestion[];
  cookFresh: CookSuggestion[];
  cookFreshPartial: CookSuggestion[];
  cookFreezer: CookSuggestion[];
  cookFreezerPartial: CookSuggestion[];
  expiringSoon: { id: string; label: string; daysUntilExpiration: number | null }[];
}

function fitsMealType(recipeMealTypes: MealType[], mealType: MealType) {
  return recipeMealTypes.length === 0 || recipeMealTypes.includes(mealType);
}

export async function getDailyRecommendations(): Promise<DailyRecommendations> {
  const userId = await requireUserId();
  const mealTypeNow = currentMealType();
  const [preparedBatches, recipes, freezerBatches, currentPlan] = await Promise.all([
    prisma.inventoryItem.findMany({
      where: { userId, kind: "PREPARED_BATCH", status: "ACTIVE" },
      include: { sourceRecipe: true },
    }),
    prisma.recipe.findMany({
      where: { userId },
      include: {
        ingredients: { include: { ingredient: true } },
        components: { include: { componentRecipe: { include: { ingredients: { include: { ingredient: true } } } } } },
        usedAsComponentIn: { include: { recipe: true } },
      },
    }),
    prisma.inventoryItem.findMany({
      where: { userId, kind: "PREPARED_BATCH", storageLocation: "FREEZER", status: "ACTIVE" },
    }),
    prisma.monthlyPlan.findUnique({
      where: { userId_monthStart: { userId, monthStart: startOfMonth(new Date()) } },
    }),
  ]);

  const preparedPortionsBySourceRecipe = new Map<string, number>();
  for (const b of preparedBatches) {
    if (!b.sourceRecipeId) continue;
    preparedPortionsBySourceRecipe.set(
      b.sourceRecipeId,
      (preparedPortionsBySourceRecipe.get(b.sourceRecipeId) ?? 0) + Number(b.quantity)
    );
  }

  const activeStock = await prisma.inventoryItem.findMany({
    where: { userId, kind: "RAW_INGREDIENT", status: "ACTIVE" },
  });
  const stockByIngredient = new Map<string, { total: number; soonestExpiration: Date | null }>();
  for (const lot of activeStock) {
    if (!lot.ingredientId) continue;
    const entry = stockByIngredient.get(lot.ingredientId) ?? { total: 0, soonestExpiration: null };
    entry.total += Number(lot.quantity);
    if (lot.expirationDate && (!entry.soonestExpiration || lot.expirationDate < entry.soonestExpiration)) {
      entry.soonestExpiration = lot.expirationDate;
    }
    stockByIngredient.set(lot.ingredientId, entry);
  }

  // --- Qué comer hoy de lo que ya tenés (lotes preparados: sobras / freezer) ---
  const eatToday: EatTodaySuggestion[] = preparedBatches
    .map((item) => {
      const d = daysUntil(item.expirationDate);
      const urgency = urgencyFromDate(item.expirationDate);
      const score = WEIGHTS.eatToday.urgency * urgency + WEIGHTS.eatToday.readiness * 1;
      const label = item.sourceRecipe?.name ?? "Lote preparado";
      const reason =
        d === null
          ? "Sin fecha de vencimiento registrada."
          : d <= 2
            ? `Vence ${d <= 0 ? "hoy o ya venció" : `en ${d} día${d === 1 ? "" : "s"}`}, conviene comerlo pronto.`
            : `Vence en ${d} días, todavía tenés margen.`;
      return {
        inventoryItemId: item.id,
        label,
        quantity: Number(item.quantity),
        expirationDate: item.expirationDate,
        daysUntilExpiration: d,
        score,
        reason,
      };
    })
    .sort((a, b) => b.score - a.score);

  // --- Señales compartidas por receta ---
  const totalFreezerPortions = freezerBatches.reduce((sum, b) => sum + Number(b.quantity), 0);
  const freezerStockLow = clamp(1 - totalFreezerPortions / 10);

  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const remainingDays = daysInMonth - today.getDate() + 1;
  let dailyAllowance = 0;
  if (currentPlan) {
    const monthStart = startOfMonth(today);
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
    const purchasesThisMonth = await prisma.purchase.findMany({
      where: { userId, purchaseDate: { gte: monthStart, lt: monthEnd } },
    });
    const spentSoFar = purchasesThisMonth.reduce((sum, p) => sum + Number(p.totalCost), 0);
    const remainingBudget = Number(currentPlan.budgetAmount) - spentSoFar;
    dailyAllowance = remainingBudget > 0 ? remainingBudget / remainingDays : 0;
  }

  function budgetFit(costPerPortion: number): number {
    if (dailyAllowance <= 0) return 0.5; // sin presupuesto configurado: neutral
    if (costPerPortion <= dailyAllowance) return 1;
    return clamp(1 - (costPerPortion - dailyAllowance) / dailyAllowance);
  }

  const maxCostPerPortion = Math.max(1, ...recipes.map((r) => recipeCostPerPortion(r))) || 1;
  const maxServings = Math.max(1, ...recipes.map((r) => r.servings));

  interface RecipeSignals {
    recipe: typeof recipes[number];
    costPerPortion: number;
    stockCoverage: number;
    missingIngredients: string[];
    expirationRescue: number;
    varietyPenalty: number;
  }

  const signals: RecipeSignals[] = recipes.map((recipe) => {
    let satisfied = 0;
    const missing: string[] = [];
    let urgencySum = 0;
    let urgencyCount = 0;

    for (const ri of recipe.ingredients) {
      const stock = stockByIngredient.get(ri.ingredientId);
      const have = stock?.total ?? 0;
      if (have >= Number(ri.quantity)) {
        satisfied += 1;
      } else {
        missing.push(ri.ingredient.name);
      }
      if (stock?.soonestExpiration) {
        urgencySum += urgencyFromDate(stock.soonestExpiration);
        urgencyCount += 1;
      }
    }

    for (const component of recipe.components) {
      const have = preparedPortionsBySourceRecipe.get(component.componentRecipeId) ?? 0;
      if (have >= component.portionsNeeded) {
        satisfied += 1;
      } else {
        missing.push(`${component.componentRecipe.name} (lote preparado)`);
      }
    }

    const totalRequirements = recipe.ingredients.length + recipe.components.length;
    const stockCoverage = totalRequirements > 0 ? satisfied / totalRequirements : 0;
    const expirationRescue = urgencyCount > 0 ? urgencySum / urgencyCount : 0;
    const costPerPortion = recipeCostPerPortion(recipe);
    const daysSinceLastCooked = recipe.lastCookedAt
      ? Math.round((today.getTime() - recipe.lastCookedAt.getTime()) / 86400000)
      : null;
    const varietyPenalty = daysSinceLastCooked === null ? 0 : clamp(1 - daysSinceLastCooked / VARIETY_WINDOW_DAYS);

    return { recipe, costPerPortion, stockCoverage, missingIngredients: missing, expirationRescue, varietyPenalty };
  });

  function comboNote(s: RecipeSignals): string {
    if (s.recipe.usedAsComponentIn.length === 0) return "";
    const names = s.recipe.usedAsComponentIn.map((c) => c.recipe.name);
    return ` Guardá lo que sobre: sirve para armar ${names.join(", ")}.`;
  }

  function buildCookSuggestion(
    s: RecipeSignals,
    score: number,
    dominant: { label: string; value: number }[]
  ): CookSuggestion {
    const top = dominant.sort((a, b) => b.value - a.value)[0];
    const reasons: Record<string, string> = {
      stock: "Tenés casi todos los ingredientes en stock.",
      vencimiento: "Usa ingredientes que vencen pronto - conviene aprovecharlos.",
      barato: "Sale barato por porción.",
      presupuesto: "Entra bien dentro del presupuesto diario que queda.",
      freezerBajo: "El freezer está con pocas porciones guardadas.",
      rendimiento: "Rinde muchas porciones, conviene para stockear el freezer.",
    };
    return {
      recipeId: s.recipe.id,
      name: s.recipe.name,
      servings: s.recipe.servings,
      costPerPortion: s.costPerPortion,
      stockCoverage: s.stockCoverage,
      missingIngredients: s.missingIngredients,
      score,
      reason: (reasons[top.label] ?? "Buena opción para hoy.") + comboNote(s),
      emoji: s.recipe.emoji,
      estimatedMinutes: s.recipe.estimatedMinutes,
    };
  }

  // --- Qué cocinar fresco hoy (según la comida que corresponde a esta hora) ---
  const freshCandidates = signals.filter(
    (s) =>
      (s.recipe.prepType === "DAILY_FRESH" || s.recipe.prepType === "BOTH") &&
      fitsMealType(s.recipe.mealTypes, mealTypeNow)
  );
  const freshScored = freshCandidates.map((s) => {
    const normalizedCost = s.costPerPortion / maxCostPerPortion;
    const bf = budgetFit(s.costPerPortion);
    const score =
      WEIGHTS.cookFresh.stockCoverage * s.stockCoverage +
      WEIGHTS.cookFresh.expirationRescue * s.expirationRescue +
      WEIGHTS.cookFresh.cheapness * (1 - normalizedCost) +
      WEIGHTS.cookFresh.budgetFit * bf -
      WEIGHTS.cookFresh.varietyPenalty * s.varietyPenalty;
    const suggestion = buildCookSuggestion(s, score, [
      { label: "stock", value: WEIGHTS.cookFresh.stockCoverage * s.stockCoverage },
      { label: "vencimiento", value: WEIGHTS.cookFresh.expirationRescue * s.expirationRescue },
      { label: "barato", value: WEIGHTS.cookFresh.cheapness * (1 - normalizedCost) },
      { label: "presupuesto", value: WEIGHTS.cookFresh.budgetFit * bf },
    ]);
    return { s, suggestion };
  });

  const cookFresh = freshScored
    .filter((x) => x.s.stockCoverage >= FULL_COVERAGE_GATE)
    .sort((a, b) => b.suggestion.score - a.suggestion.score)
    .slice(0, 3)
    .map((x) => x.suggestion);

  const cookFreshPartial = freshScored
    .filter((x) => x.s.stockCoverage >= PARTIAL_COVERAGE_GATE && x.s.stockCoverage < FULL_COVERAGE_GATE)
    .sort((a, b) => b.suggestion.score - a.suggestion.score)
    .slice(0, 3)
    .map((x) => x.suggestion);

  // --- Qué cocinar para el freezer hoy ---
  const freezerCandidates = signals.filter((s) => s.recipe.prepType === "FREEZER_BATCH" || s.recipe.prepType === "BOTH");
  const freezerScored = freezerCandidates.map((s) => {
    const normalizedYield = s.recipe.servings / maxServings;
    const bf = budgetFit(s.costPerPortion);
    const score =
      WEIGHTS.cookFreezer.stockCoverage * s.stockCoverage +
      WEIGHTS.cookFreezer.expirationRescue * s.expirationRescue +
      WEIGHTS.cookFreezer.freezerStockLow * freezerStockLow +
      WEIGHTS.cookFreezer.yield * normalizedYield +
      WEIGHTS.cookFreezer.budgetFit * bf;
    const suggestion = buildCookSuggestion(s, score, [
      { label: "stock", value: WEIGHTS.cookFreezer.stockCoverage * s.stockCoverage },
      { label: "vencimiento", value: WEIGHTS.cookFreezer.expirationRescue * s.expirationRescue },
      { label: "freezerBajo", value: WEIGHTS.cookFreezer.freezerStockLow * freezerStockLow },
      { label: "rendimiento", value: WEIGHTS.cookFreezer.yield * normalizedYield },
      { label: "presupuesto", value: WEIGHTS.cookFreezer.budgetFit * bf },
    ]);
    return { s, suggestion };
  });

  const cookFreezer = freezerScored
    .filter((x) => x.s.stockCoverage >= FULL_COVERAGE_GATE)
    .sort((a, b) => b.suggestion.score - a.suggestion.score)
    .slice(0, 3)
    .map((x) => x.suggestion);

  const cookFreezerPartial = freezerScored
    .filter((x) => x.s.stockCoverage >= PARTIAL_COVERAGE_GATE && x.s.stockCoverage < FULL_COVERAGE_GATE)
    .sort((a, b) => b.suggestion.score - a.suggestion.score)
    .slice(0, 3)
    .map((x) => x.suggestion);

  // --- Alertas de vencimiento (cualquier stock activo, crudo o preparado) ---
  const allActiveWithExpiration = await prisma.inventoryItem.findMany({
    where: { userId, status: "ACTIVE", expirationDate: { not: null } },
    include: { ingredient: true, sourceRecipe: true },
    orderBy: { expirationDate: "asc" },
    take: 10,
  });
  const expiringSoon = allActiveWithExpiration
    .map((item) => ({
      id: item.id,
      label: item.ingredient?.name ?? item.sourceRecipe?.name ?? "Item",
      daysUntilExpiration: daysUntil(item.expirationDate),
    }))
    .filter((x) => x.daysUntilExpiration !== null && x.daysUntilExpiration <= URGENCY_WINDOW_DAYS);

  return { mealTypeNow, eatToday, cookFresh, cookFreshPartial, cookFreezer, cookFreezerPartial, expiringSoon };
}





