import type { MealType, PlanCadence, Prisma, PurchaseTiming, Unit } from "@prisma/client";
import { prisma } from "../db";
import { requireUserId } from "../auth";

export const CADENCE_DAYS: Record<PlanCadence, number> = {
  WEEKLY: 7,
  BIWEEKLY: 15,
  MONTHLY: 30,
};

/** Recorremos las 3 comidas en secuencia, compartiendo el mismo presupuesto y stock. */
const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER"];

function recipeFitsMealType(recipe: { mealTypes: MealType[] }, mealType: MealType) {
  return recipe.mealTypes.length === 0 || recipe.mealTypes.includes(mealType);
}

const INTEGER_UNITS = new Set<Unit>(["UNIT", "PACKAGE", "DOZEN"]);
const PROTEIN_TAGS = ["pollo", "carne", "cerdo", "pescado", "huevo", "legumbres", "vegetariana"];
const NO_EXTRA_RESERVE = new Set([
  "Caldo de verduras",
  "Canela",
  "Comino",
  "Curry",
  "Levadura seca",
  "Orégano",
  "Pimentón",
  "Pimienta",
  "Sal",
]);
const SINGLE_EXTRA_RESERVE = new Set([
  "Aceite de girasol",
  "Aceite de oliva",
  "Mayonesa",
  "Miel",
  "Mostaza",
  "Pasta de maní",
  "Salsa de soja",
  "Vinagre",
]);
const FREEZABLE_FRESH = new Set(["Pollo", "Carne picada", "Carne vacuna", "Cerdo", "Chorizo"]);
const BUDGET_USAGE_TARGET = 0.98;
const MAX_RESERVE_ITERATIONS = 400;
const EPSILON = 0.0001;
const UNIT_SHORT_LABELS: Record<Unit, string> = {
  GRAM: "g",
  KILOGRAM: "kg",
  MILLILITER: "ml",
  LITER: "l",
  UNIT: "unidad",
  PACKAGE: "paquete",
  DOZEN: "docena",
};

type RecipeWithIngredients = Prisma.RecipeGetPayload<{
  include: { ingredients: { include: { ingredient: true } } };
}>;

type IngredientForPlanning = RecipeWithIngredients["ingredients"][number]["ingredient"];
type PurchasableIngredient = Pick<
  IngredientForPlanning,
  "defaultUnit" | "purchaseUnitQuantity" | "referenceUnitCost"
>;

interface DemandEntry {
  ingredient: IngredientForPlanning;
  quantity: number;
  recipeQuantity: number;
  reserveQuantity: number;
  recipeIds: Set<string>;
  catalogRecipeCount: number;
  isStaple: boolean;
}

interface IngredientUsage {
  ingredient: IngredientForPlanning;
  recipeIds: Set<string>;
}

export interface ScheduledPurchase {
  ingredientId: string;
  ingredientName: string;
  unit: Unit;
  quantity: number;
  estimatedUnitCost: number | null;
  estimatedCost: number;
  purchaseTiming: PurchaseTiming;
  buyAfter: Date;
  reason: string;
}

export interface SmartSupplyResult {
  listId: string;
  cadence: PlanCadence;
  horizonDays: number;
  targetPortions: number;
  plannedPortions: number;
  recipeCount: number;
  estimatedCost: number;
  stockSavings: number;
  remainingBudget: number | null;
}

function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function startOfDay(value: Date) {
  const result = new Date(value);
  result.setHours(0, 0, 0, 0);
  return result;
}

function addDays(value: Date, days: number) {
  const result = new Date(value);
  result.setDate(result.getDate() + days);
  return result;
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roundQuantity(value: number) {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

function fallbackPurchaseIncrement(unit: Unit) {
  if (INTEGER_UNITS.has(unit)) return 1;
  if (unit === "GRAM" || unit === "MILLILITER") return 10;
  if (unit === "LITER") return 1;
  return 0.1;
}

export function purchaseIncrementFor(ingredient: PurchasableIngredient) {
  const configured = Number(ingredient.purchaseUnitQuantity ?? 0);
  return configured > 0 ? configured : fallbackPurchaseIncrement(ingredient.defaultUnit);
}

export function roundToPurchaseUnit(quantity: number, increment: number) {
  if (quantity <= EPSILON) return 0;
  const units = Math.ceil((quantity - EPSILON) / increment);
  return roundQuantity(units * increment);
}

function purchaseQuantityForShortage(shortage: number, ingredient: PurchasableIngredient) {
  return roundToPurchaseUnit(shortage, purchaseIncrementFor(ingredient));
}

export function splitIntoPurchaseUnits(total: number, waves: number, increment: number): number[] {
  const unitCount = Math.max(0, Math.round(total / increment));
  if (unitCount === 0) return [];

  const activeWaves = Math.min(Math.max(waves, 1), unitCount);
  const base = Math.floor(unitCount / activeWaves);
  const remainder = unitCount % activeWaves;

  return Array.from({ length: activeWaves }, (_, index) =>
    roundQuantity((base + (index < remainder ? 1 : 0)) * increment)
  );
}

function stableSignal(value: string) {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return hash / 997;
}

function ingredientShoppingCost(
  requiredQuantity: number,
  availableQuantity: number,
  ingredient: PurchasableIngredient
) {
  const shortage = Math.max(requiredQuantity - availableQuantity, 0);
  const purchaseQuantity = purchaseQuantityForShortage(shortage, ingredient);
  return roundMoney(purchaseQuantity * Number(ingredient.referenceUnitCost ?? 0));
}

function fullRecipePurchaseCost(recipe: RecipeWithIngredients) {
  return recipe.ingredients.reduce(
    (sum, row) => sum + ingredientShoppingCost(Number(row.quantity), 0, row.ingredient),
    0
  );
}

function proteinTag(recipe: RecipeWithIngredients) {
  return PROTEIN_TAGS.find((tag) => recipe.tags.includes(tag)) ?? "mixta";
}

function buildStockMap(
  lots: { ingredientId: string | null; quantity: Prisma.Decimal; expirationDate: Date | null }[],
  planningStart: Date
) {
  const stock = new Map<string, number>();
  for (const lot of lots) {
    if (!lot.ingredientId) continue;
    if (lot.expirationDate && lot.expirationDate < planningStart) continue;
    stock.set(lot.ingredientId, (stock.get(lot.ingredientId) ?? 0) + Number(lot.quantity));
  }
  return stock;
}

function incrementalShoppingCost(
  recipe: RecipeWithIngredients,
  demand: Map<string, DemandEntry>,
  stock: Map<string, number>
) {
  let cost = 0;
  for (const row of recipe.ingredients) {
    const currentDemand = demand.get(row.ingredientId)?.quantity ?? 0;
    const available = stock.get(row.ingredientId) ?? 0;
    const before = ingredientShoppingCost(currentDemand, available, row.ingredient);
    const after = ingredientShoppingCost(
      currentDemand + Number(row.quantity),
      available,
      row.ingredient
    );
    cost += after - before;
  }
  return roundMoney(cost);
}

function shoppingCostForDemand(demand: Map<string, DemandEntry>, stock: Map<string, number>) {
  let cost = 0;
  for (const [ingredientId, entry] of demand) {
    cost += ingredientShoppingCost(
      entry.quantity,
      stock.get(ingredientId) ?? 0,
      entry.ingredient
    );
  }
  return roundMoney(cost);
}

function stockCoverage(
  recipe: RecipeWithIngredients,
  demand: Map<string, DemandEntry>,
  stock: Map<string, number>
) {
  if (recipe.ingredients.length === 0) return 0;
  const covered = recipe.ingredients.reduce((sum, row) => {
    const reserved = demand.get(row.ingredientId)?.quantity ?? 0;
    const available = Math.max((stock.get(row.ingredientId) ?? 0) - reserved, 0);
    return sum + clamp(available / Number(row.quantity));
  }, 0);
  return covered / recipe.ingredients.length;
}

function durabilityScore(recipe: RecipeWithIngredients, horizonDays: number) {
  if (recipe.ingredients.length === 0) return 0;
  const durable = recipe.ingredients.filter((row) => {
    const shelfLife = row.ingredient.typicalShelfLifeDays ?? 365;
    return row.ingredient.category !== "FRESH" || shelfLife >= horizonDays;
  }).length;
  return durable / recipe.ingredients.length;
}

function freshIngredientRatio(recipe: RecipeWithIngredients) {
  if (recipe.ingredients.length === 0) return 0;
  return recipe.ingredients.filter((row) => row.ingredient.category === "FRESH").length / recipe.ingredients.length;
}

function addRecipeDemand(recipe: RecipeWithIngredients, demand: Map<string, DemandEntry>) {
  for (const row of recipe.ingredients) {
    const quantity = Number(row.quantity);
    const existing = demand.get(row.ingredientId);
    if (existing) {
      existing.quantity += quantity;
      existing.recipeQuantity += quantity;
      existing.recipeIds.add(recipe.id);
    } else {
      demand.set(row.ingredientId, {
        ingredient: row.ingredient,
        quantity,
        recipeQuantity: quantity,
        reserveQuantity: 0,
        recipeIds: new Set([recipe.id]),
        catalogRecipeCount: 0,
        isStaple: false,
      });
    }
  }
}

/** Básicos de despensa (café, yerba, papel higiénico...): se suman siempre, sin depender de ninguna receta. */
function addStapleDemand(staple: IngredientForPlanning & { stapleQuantity: unknown }, demand: Map<string, DemandEntry>) {
  const quantity = Number(staple.stapleQuantity ?? 0);
  if (quantity <= 0) return;
  const existing = demand.get(staple.id);
  if (existing) {
    existing.quantity += quantity;
    existing.isStaple = true;
  } else {
    demand.set(staple.id, {
      ingredient: staple,
      quantity,
      recipeQuantity: 0,
      reserveQuantity: 0,
      recipeIds: new Set(),
      catalogRecipeCount: 0,
      isStaple: true,
    });
  }
}

export function scheduleIngredientPurchases({
  demand,
  stock,
  planningStart,
  horizonDays,
}: {
  demand: Map<string, DemandEntry>;
  stock: Map<string, number>;
  planningStart: Date;
  horizonDays: number;
}): ScheduledPurchase[] {
  const rows: ScheduledPurchase[] = [];

  for (const [ingredientId, entry] of demand) {
    const shortage = Math.max(entry.quantity - (stock.get(ingredientId) ?? 0), 0);
    if (shortage <= EPSILON) continue;

    const ingredient = entry.ingredient;
    const shelfLife = ingredient.typicalShelfLifeDays ?? 365;
    const reserveCanFreeze = entry.reserveQuantity > EPSILON && isFreezableFresh(ingredient);
    const isDurable = ingredient.category !== "FRESH" || shelfLife >= horizonDays || reserveCanFreeze;
    const unitCost = ingredient.referenceUnitCost === null ? null : Number(ingredient.referenceUnitCost);
    const increment = purchaseIncrementFor(ingredient);
    const purchaseQuantity = purchaseQuantityForShortage(shortage, ingredient);
    const recipeUse =
      entry.recipeIds.size > 1
        ? "Aparece en " + entry.recipeIds.size + " recetas del plan."
        : entry.recipeIds.size === 1
          ? "Se usa en una receta del plan."
          : "";
    const reserveUse =
      entry.reserveQuantity > EPSILON
        ? "Incluye reserva durable para aprovechar el presupuesto y sirve en " +
          entry.catalogRecipeCount +
          " recetas del catálogo."
        : "";

    const presentationReason = (quantity: number) => {
      if (ingredient.soldByWeight) {
        return (
          "Cantidad comprable por peso en pasos de " +
          increment.toLocaleString("es-UY", { maximumFractionDigits: 3 }) +
          " " +
          UNIT_SHORT_LABELS[ingredient.defaultUnit] +
          "."
        );
      }

      const units = Math.max(1, Math.round(quantity / increment));
      const presentation = units === 1 ? "presentación completa" : "presentaciones completas";
      const sourceLabel = ingredient.pricePackageLabel
        ? " (" + ingredient.pricePackageLabel + ")"
        : "";
      return "Comprá " + units + " " + presentation + " de Géant" + sourceLabel + ".";
    };

    if (isDurable) {
      const durabilityReason = entry.isStaple
        ? "Básico de despensa: lo comprás todos los meses."
        : ingredient.category === "FROZEN"
          ? "Se conserva en el freezer durante todo el período."
          : reserveCanFreeze
            ? "Proteína para porcionar y congelar; así cubre todo el período."
            : ingredient.category === "FRESH"
              ? "Es un fresco resistente: su duración estimada cubre los " + horizonDays + " días."
              : "Compra base: dura los " + horizonDays + " días sin reposición.";
      rows.push({
        ingredientId,
        ingredientName: ingredient.name,
        unit: ingredient.defaultUnit,
        quantity: purchaseQuantity,
        estimatedUnitCost: unitCost,
        estimatedCost: roundMoney(purchaseQuantity * (unitCost ?? 0)),
        purchaseTiming: "STOCK_UP",
        buyAfter: planningStart,
        reason: [durabilityReason, recipeUse, reserveUse, presentationReason(purchaseQuantity)]
          .filter(Boolean)
          .join(" "),
      });
      continue;
    }

    const waveDays = Math.max(3, Math.min(7, shelfLife - 1));
    const waveCount = Math.max(1, Math.ceil(horizonDays / waveDays));
    const quantities = splitIntoPurchaseUnits(purchaseQuantity, waveCount, increment);

    quantities.forEach((quantity, index) => {
      const buyAfter = addDays(planningStart, index * waveDays);
      rows.push({
        ingredientId,
        ingredientName: ingredient.name,
        unit: ingredient.defaultUnit,
        quantity,
        estimatedUnitCost: unitCost,
        estimatedCost: roundMoney(quantity * (unitCost ?? 0)),
        purchaseTiming: index === 0 ? "FRESH_NOW" : "REFRESH_LATER",
        buyAfter,
        reason: [
          index === 0
            ? "Fresco para los primeros días."
            : "Reposición fresca: compralo cerca de esta fecha para evitar desperdicio.",
          recipeUse,
          presentationReason(quantity),
        ]
          .filter(Boolean)
          .join(" "),
      });
    });
  }

  return rows.sort((a, b) => {
    const dateDiff = a.buyAfter.getTime() - b.buyAfter.getTime();
    if (dateDiff !== 0) return dateDiff;
    if (a.purchaseTiming !== b.purchaseTiming) return a.purchaseTiming.localeCompare(b.purchaseTiming);
    return a.ingredientName.localeCompare(b.ingredientName, "es");
  });
}

function buildIngredientUsage(recipes: RecipeWithIngredients[]) {
  const usage = new Map<string, IngredientUsage>();
  for (const recipe of recipes) {
    for (const row of recipe.ingredients) {
      const existing = usage.get(row.ingredientId);
      if (existing) {
        existing.recipeIds.add(recipe.id);
      } else {
        usage.set(row.ingredientId, {
          ingredient: row.ingredient,
          recipeIds: new Set([recipe.id]),
        });
      }
    }
  }
  return usage;
}

function isFreezableFresh(ingredient: IngredientForPlanning) {
  return ingredient.category === "FRESH" && FREEZABLE_FRESH.has(ingredient.name);
}

function reserveUnitQuantity(ingredient: IngredientForPlanning) {
  const increment = purchaseIncrementFor(ingredient);
  if (ingredient.soldByWeight && ingredient.defaultUnit === "KILOGRAM") {
    return roundToPurchaseUnit(isFreezableFresh(ingredient) ? 0.5 : 0.5, increment);
  }
  return increment;
}

function reserveLimit(usage: IngredientUsage, horizonDays: number) {
  const ingredient = usage.ingredient;
  if (NO_EXTRA_RESERVE.has(ingredient.name)) return 0;
  if (SINGLE_EXTRA_RESERVE.has(ingredient.name)) return 1;

  const periodUnits = horizonDays <= 7 ? 1 : horizonDays <= 15 ? 2 : 3;
  if (isFreezableFresh(ingredient)) return periodUnits;
  if (ingredient.category === "FROZEN") return periodUnits + 1;
  if (ingredient.category === "FRESH") return 1;
  if (ingredient.defaultUnit === "PACKAGE" && usage.recipeIds.size < 5) return 1;
  return periodUnits;
}

function reserveIncrementalCost(
  usage: IngredientUsage,
  demand: Map<string, DemandEntry>,
  stock: Map<string, number>
) {
  const existingQuantity = demand.get(usage.ingredient.id)?.quantity ?? 0;
  const available = stock.get(usage.ingredient.id) ?? 0;
  const before = ingredientShoppingCost(existingQuantity, available, usage.ingredient);
  const after = ingredientShoppingCost(
    existingQuantity + reserveUnitQuantity(usage.ingredient),
    available,
    usage.ingredient
  );
  return roundMoney(after - before);
}

function addReserveDemand(usage: IngredientUsage, demand: Map<string, DemandEntry>) {
  const reserveQuantity = reserveUnitQuantity(usage.ingredient);
  const existing = demand.get(usage.ingredient.id);
  if (existing) {
    existing.quantity += reserveQuantity;
    existing.reserveQuantity += reserveQuantity;
    existing.catalogRecipeCount = usage.recipeIds.size;
    return;
  }

  demand.set(usage.ingredient.id, {
    ingredient: usage.ingredient,
    quantity: reserveQuantity,
    recipeQuantity: 0,
    reserveQuantity,
    recipeIds: new Set(),
    catalogRecipeCount: usage.recipeIds.size,
    isStaple: false,
  });
}

function completeBudgetWithDurableReserve({
  recipes,
  demand,
  stock,
  budget,
  horizonDays,
}: {
  recipes: RecipeWithIngredients[];
  demand: Map<string, DemandEntry>;
  stock: Map<string, number>;
  budget: number;
  horizonDays: number;
}) {
  if (budget <= 0) return shoppingCostForDemand(demand, stock);

  const candidates = Array.from(buildIngredientUsage(recipes).values()).filter((usage) => {
    const ingredient = usage.ingredient;
    const durableFresh = ingredient.category === "FRESH" &&
      (isFreezableFresh(ingredient) || (ingredient.typicalShelfLifeDays ?? 0) >= horizonDays);
    return (
      !NO_EXTRA_RESERVE.has(ingredient.name) &&
      (ingredient.category !== "FRESH" || durableFresh) &&
      Number(ingredient.referenceUnitCost ?? 0) > 0 &&
      purchaseIncrementFor(ingredient) > 0
    );
  });
  const reserveCounts = new Map<string, number>();
  let currentCost = shoppingCostForDemand(demand, stock);
  let iterations = 0;

  while (currentCost < budget * BUDGET_USAGE_TARGET && iterations < MAX_RESERVE_ITERATIONS) {
    iterations += 1;
    const remaining = roundMoney(budget - currentCost);
    const utilization = currentCost / budget;
    let best:
      | {
          usage: IngredientUsage;
          incrementalCost: number;
          score: number;
        }
      | undefined;

    for (const usage of candidates) {
      const ingredient = usage.ingredient;
      const reservedUnits = reserveCounts.get(ingredient.id) ?? 0;
      if (reservedUnits >= reserveLimit(usage, horizonDays)) continue;

      const incrementalCost = reserveIncrementalCost(usage, demand, stock);
      if (incrementalCost <= 0 || incrementalCost > remaining + EPSILON) continue;

      const selectedBonus = (demand.get(ingredient.id)?.recipeQuantity ?? 0) > 0 ? 4 : 0;
      const categoryValue =
        isFreezableFresh(ingredient)
          ? 10
          : ingredient.category === "FROZEN"
            ? 9
            : ingredient.category === "DRY_GOODS"
              ? 6
              : ingredient.category === "PANTRY"
                ? 5
                : 4;
      const versatility = Math.min(usage.recipeIds.size, 8) * 1.8;
      const repeatPenalty = reservedUnits * 3.5;
      const fit = incrementalCost / Math.max(remaining, 1);
      const fitValue = fit * (utilization >= 0.85 ? 14 : 3);
      const score =
        categoryValue +
        versatility +
        selectedBonus +
        fitValue +
        stableSignal(ingredient.name) -
        repeatPenalty;

      if (!best || score > best.score) {
        best = { usage, incrementalCost, score };
      }
    }

    if (!best) break;
    addReserveDemand(best.usage, demand);
    reserveCounts.set(best.usage.ingredient.id, (reserveCounts.get(best.usage.ingredient.id) ?? 0) + 1);
    currentCost = shoppingCostForDemand(demand, stock);
  }

  return currentCost;
}

function resolvePlanningStart(monthStart: Date) {
  const today = startOfDay(new Date());
  const anchor = startOfDay(monthStart);
  const sameMonth =
    today.getFullYear() === anchor.getFullYear() && today.getMonth() === anchor.getMonth();
  return sameMonth ? today : anchor;
}

export async function generateSmartSupplyPlan(planId: string): Promise<SmartSupplyResult> {
  const userId = await requireUserId();
  const plan = await prisma.monthlyPlan.findUniqueOrThrow({ where: { id: planId, userId } });
  const planningStart = resolvePlanningStart(plan.monthStart);
  const horizonDays = CADENCE_DAYS[plan.cadence];
  const portionsPerMeal = horizonDays * Math.max(plan.householdSize, 1);

  const [recipes, stockLots, staples] = await Promise.all([
    prisma.recipe.findMany({
      where: { userId, ingredients: { some: {} } },
      include: { ingredients: { include: { ingredient: true } } },
    }),
    prisma.inventoryItem.findMany({
      where: { userId, kind: "RAW_INGREDIENT", status: "ACTIVE" },
      select: { ingredientId: true, quantity: true, expirationDate: true },
    }),
    prisma.ingredient.findMany({ where: { userId, isStaple: true } }),
  ]);

  const eligibleRecipes = recipes.filter(
    (recipe) => recipe.servings > 0 && recipe.ingredients.every((row) => Number(row.quantity) > 0)
  );
  const stock = buildStockMap(stockLots, planningStart);
  const demand = new Map<string, DemandEntry>();
  for (const staple of staples) {
    addStapleDemand(staple, demand);
  }
  const selected = new Map<string, { recipe: RecipeWithIngredients; batches: number }>();
  const proteinCounts = new Map<string, number>();
  const budget = Number(plan.budgetAmount);
  const fullCostsPerPortion = eligibleRecipes.map((recipe) => fullRecipePurchaseCost(recipe) / recipe.servings);
  const maxCostPerPortion = Math.max(1, ...fullCostsPerPortion);

  let estimatedShoppingCost = shoppingCostForDemand(demand, stock);
  let plannedPortions = 0;
  let targetPortions = 0;

  for (const mealType of MEAL_SLOTS) {
    targetPortions += portionsPerMeal;
    const slotRecipes = eligibleRecipes.filter((recipe) => recipeFitsMealType(recipe, mealType));
    if (slotRecipes.length === 0) continue;

    let iterations = 0;
    while (plannedPortions < targetPortions && iterations < 250) {
      iterations += 1;
      const remainingPortions = targetPortions - plannedPortions;
      let best:
        | {
            recipe: RecipeWithIngredients;
            incrementalCost: number;
            score: number;
          }
        | undefined;

      for (const recipe of slotRecipes) {
        const currentBatches = selected.get(recipe.id)?.batches ?? 0;
        const baseMax = plan.cadence === "WEEKLY" ? 1 : plan.cadence === "BIWEEKLY" ? 2 : 3;
        const freezerBonus = recipe.prepType === "FREEZER_BATCH" || recipe.prepType === "BOTH" ? 1 : 0;
        if (currentBatches >= baseMax + freezerBonus) continue;

        const incrementalCost = incrementalShoppingCost(recipe, demand, stock);
        if (budget > 0 && estimatedShoppingCost + incrementalCost > budget * 1.01) continue;

        const perPortion = incrementalCost / recipe.servings;
        const affordability = 1 - clamp(perPortion / maxCostPerPortion);
        const inStock = stockCoverage(recipe, demand, stock);
        const durable = durabilityScore(recipe, horizonDays);
        const freezerFit =
          horizonDays >= 15 && (recipe.prepType === "FREEZER_BATCH" || recipe.prepType === "BOTH") ? 1 : 0;
        const freshRatio = freshIngredientRatio(recipe);
        const selectedCount = selected.size;
        const repeatPenalty = currentBatches * 0.32;
        const protein = proteinTag(recipe);
        const proteinPenalty = (proteinCounts.get(protein) ?? 0) / Math.max(selectedCount, 1);
        const portionFit = clamp(remainingPortions / recipe.servings);
        const favorite = recipe.isFavorite ? 1 : 0;
        const score =
          affordability * 0.27 +
          inStock * 0.23 +
          durable * (horizonDays >= 15 ? 0.13 : 0.06) +
          freezerFit * 0.12 +
          freshRatio * 0.07 +
          portionFit * 0.08 +
          favorite * 0.05 +
          stableSignal(recipe.name) * 0.05 -
          repeatPenalty -
          proteinPenalty * 0.16;

        if (!best || score > best.score) best = { recipe, incrementalCost, score };
      }

      if (!best) break;

      const current = selected.get(best.recipe.id);
      selected.set(best.recipe.id, {
        recipe: best.recipe,
        batches: (current?.batches ?? 0) + 1,
      });
      addRecipeDemand(best.recipe, demand);
      estimatedShoppingCost = roundMoney(estimatedShoppingCost + best.incrementalCost);
      plannedPortions += best.recipe.servings;
      const protein = proteinTag(best.recipe);
      proteinCounts.set(protein, (proteinCounts.get(protein) ?? 0) + 1);
    }
  }

  const recipeCostWithoutStock = shoppingCostForDemand(demand, new Map());
  const recipeCostWithStock = shoppingCostForDemand(demand, stock);
  const stockSavings = Math.max(roundMoney(recipeCostWithoutStock - recipeCostWithStock), 0);

  if (selected.size > 0) {
    completeBudgetWithDurableReserve({
      recipes: eligibleRecipes,
      demand,
      stock,
      budget,
      horizonDays,
    });
  }

  const purchases = scheduleIngredientPurchases({
    demand,
    stock,
    planningStart,
    horizonDays,
  });
  const roundedEstimatedCost = roundMoney(
    purchases.reduce((sum, row) => sum + row.estimatedCost, 0)
  );

  const list = await prisma.$transaction(async (tx) => {
    await tx.plannedRecipe.deleteMany({ where: { monthlyPlanId: planId } });
    if (selected.size > 0) {
      await tx.plannedRecipe.createMany({
        data: Array.from(selected.values()).map(({ recipe, batches }) => ({
          monthlyPlanId: planId,
          recipeId: recipe.id,
          plannedBatches: batches,
        })),
      });
    }

    await tx.shoppingList.updateMany({
      where: { userId, monthlyPlanId: planId, status: "ACTIVE" },
      data: { status: "DRAFT" },
    });

    const created = await tx.shoppingList.create({
      data: {
        userId,
        monthlyPlanId: planId,
        status: "ACTIVE",
        isSmart: true,
        estimatedCost: roundedEstimatedCost,
        targetPortions,
        items: {
          create: purchases.map((row) => ({
            ingredientId: row.ingredientId,
            neededQuantity: row.quantity,
            estimatedUnitCost: row.estimatedUnitCost,
            purchaseTiming: row.purchaseTiming,
            buyAfter: row.buyAfter,
            reason: row.reason,
          })),
        },
      },
    });

    await tx.monthlyPlan.update({
      where: { id: planId, userId },
      data: { status: "SHOPPING" },
    });

    return created;
  });

  return {
    listId: list.id,
    cadence: plan.cadence,
    horizonDays,
    targetPortions,
    plannedPortions,
    recipeCount: selected.size,
    estimatedCost: roundedEstimatedCost,
    stockSavings,
    remainingBudget: budget > 0 ? roundMoney(budget - roundedEstimatedCost) : null,
  };
}

export async function generateShoppingListFromCurrentPlan(planId: string) {
  const userId = await requireUserId();
  const plan = await prisma.monthlyPlan.findUniqueOrThrow({
    where: { id: planId, userId },
    include: {
      plannedRecipes: {
        include: {
          recipe: { include: { ingredients: { include: { ingredient: true } } } },
        },
      },
    },
  });

  const planningStart = resolvePlanningStart(plan.monthStart);
  const horizonDays = CADENCE_DAYS[plan.cadence];
  const [stockLots, staples] = await Promise.all([
    prisma.inventoryItem.findMany({
      where: { userId, kind: "RAW_INGREDIENT", status: "ACTIVE" },
      select: { ingredientId: true, quantity: true, expirationDate: true },
    }),
    prisma.ingredient.findMany({ where: { userId, isStaple: true } }),
  ]);
  const stock = buildStockMap(stockLots, planningStart);
  const demand = new Map<string, DemandEntry>();
  for (const staple of staples) {
    addStapleDemand(staple, demand);
  }

  for (const planned of plan.plannedRecipes) {
    for (let batch = 0; batch < planned.plannedBatches; batch += 1) {
      addRecipeDemand(planned.recipe, demand);
    }
  }

  const purchases = scheduleIngredientPurchases({ demand, stock, planningStart, horizonDays });
  const estimatedCost = purchases.reduce((sum, row) => sum + row.estimatedCost, 0);
  const targetPortions = plan.plannedRecipes.reduce(
    (sum, row) => sum + row.recipe.servings * row.plannedBatches,
    0
  );

  return prisma.shoppingList.create({
    data: {
      userId,
      monthlyPlanId: planId,
      status: "ACTIVE",
      isSmart: false,
      estimatedCost,
      targetPortions,
      items: {
        create: purchases.map((row) => ({
          ingredientId: row.ingredientId,
          neededQuantity: row.quantity,
          estimatedUnitCost: row.estimatedUnitCost,
          purchaseTiming: row.purchaseTiming,
          buyAfter: row.buyAfter,
          reason: row.reason,
        })),
      },
    },
    include: { items: { include: { ingredient: true } } },
  });
}