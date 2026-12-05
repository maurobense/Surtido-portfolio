import type { MealDestination } from "@prisma/client";
import { requireUserId } from "../auth";
import { prisma } from "../db";
import { FREEZER_BATCH_SHELF_LIFE_DAYS, FRIDGE_LEFTOVER_SHELF_LIFE_DAYS, getActiveStockTotals } from "./inventory";

export interface SubstitutionChoice {
  substitutionGroup: string;
  options: { ingredientId: string; name: string; available: number }[];
}

export async function getSubstitutionChoices(recipeId: string): Promise<SubstitutionChoice[]> {
  const userId = await requireUserId();
  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, userId },
    include: { ingredients: { include: { ingredient: true } } },
  });
  if (!recipe) throw new Error("Receta no encontrada.");

  const groups = [...new Set(recipe.ingredients.map((ri) => ri.ingredient.substitutionGroup).filter((g): g is string => !!g))];
  const choices: SubstitutionChoice[] = [];
  for (const group of groups) {
    const siblings = await prisma.ingredient.findMany({
      where: { userId, substitutionGroup: group },
      select: { id: true, name: true },
    });
    const totals = await getActiveStockTotals(userId, siblings.map((s) => s.id));
    const withStock = siblings.filter((s) => (totals.get(s.id) ?? 0) > 0);
    if (withStock.length < 2) continue;
    choices.push({
      substitutionGroup: group,
      options: withStock
        .map((s) => ({ ingredientId: s.id, name: s.name, available: totals.get(s.id) ?? 0 }))
        .sort((a, b) => b.available - a.available),
    });
  }
  return choices;
}

async function resolveStockIngredientIds(
  userId: string,
  recipeIngredients: { ingredientId: string; ingredient: { substitutionGroup: string | null } }[],
  overrides?: Record<string, string>
): Promise<Map<string, string>> {
  const resolved = new Map<string, string>();
  const groupStockCache = new Map<string, { id: string }[]>();

  for (const ri of recipeIngredients) {
    const group = ri.ingredient.substitutionGroup;
    const override = overrides?.[group ?? ""];

    if (group && override) {
      const validSibling = await prisma.ingredient.findFirst({
        where: { id: override, userId, substitutionGroup: group },
        select: { id: true },
      });
      if (!validSibling) throw new Error("Sustitución de ingrediente inválida.");
      resolved.set(ri.ingredientId, override);
      continue;
    }

    if (!group) {
      resolved.set(ri.ingredientId, ri.ingredientId);
      continue;
    }

    if (!groupStockCache.has(group)) {
      const siblings = await prisma.ingredient.findMany({ where: { userId, substitutionGroup: group }, select: { id: true } });
      const totals = await getActiveStockTotals(userId, siblings.map((s) => s.id));
      groupStockCache.set(group, siblings.filter((s) => (totals.get(s.id) ?? 0) > 0));
    }
    const withStock = groupStockCache.get(group)!;
    resolved.set(ri.ingredientId, withStock.length === 1 ? withStock[0].id : ri.ingredientId);
  }

  return resolved;
}

export async function cookRecipe(data: {
  recipeId: string;
  portionsMade: number;
  portionsEatenNow: number;
  destination: MealDestination;
  ingredientOverrides?: Record<string, string>;
}) {
  const userId = await requireUserId();
  const recipe = await prisma.recipe.findFirstOrThrow({
    where: { id: data.recipeId, userId },
    include: { ingredients: { include: { ingredient: true } }, components: true },
  });
  const scale = recipe.servings > 0 ? data.portionsMade / recipe.servings : 1;
  const stockIngredientIds = await resolveStockIngredientIds(userId, recipe.ingredients, data.ingredientOverrides);

  return prisma.$transaction(async (tx) => {
    const mealLog = await tx.mealLog.create({
      data: {
        userId,
        recipeId: data.recipeId,
        portionsMade: data.portionsMade,
        portionsEatenNow: data.portionsEatenNow,
        destination: data.destination,
      },
    });

    for (const recipeIngredient of recipe.ingredients) {
      let needed = Number(recipeIngredient.quantity) * scale;
      if (needed <= 0) continue;
      const stockIngredientId = stockIngredientIds.get(recipeIngredient.ingredientId) ?? recipeIngredient.ingredientId;
      const lots = await tx.inventoryItem.findMany({
        where: { userId, ingredientId: stockIngredientId, kind: "RAW_INGREDIENT", status: "ACTIVE" },
        orderBy: [{ expirationDate: "asc" }, { createdAt: "asc" }],
      });
      for (const lot of lots) {
        if (needed <= 0) break;
        const available = Number(lot.quantity);
        const used = Math.min(available, needed);
        if (used <= 0) continue;
        await tx.mealLogIngredientUsage.create({
          data: { mealLogId: mealLog.id, inventoryItemId: lot.id, quantityUsed: used },
        });
        const remaining = available - used;
        await tx.inventoryItem.update({
          where: { id: lot.id, userId },
          data: { quantity: Math.max(remaining, 0), status: remaining <= 0 ? "DEPLETED" : "ACTIVE" },
        });
        needed -= used;
      }
    }

    for (const component of recipe.components) {
      let needed = component.portionsNeeded * scale;
      if (needed <= 0) continue;
      const batches = await tx.inventoryItem.findMany({
        where: { userId, sourceRecipeId: component.componentRecipeId, kind: "PREPARED_BATCH", status: "ACTIVE" },
        orderBy: [{ expirationDate: "asc" }, { createdAt: "asc" }],
      });
      for (const batch of batches) {
        if (needed <= 0) break;
        const available = Number(batch.quantity);
        const used = Math.min(available, needed);
        if (used <= 0) continue;
        await tx.mealLogIngredientUsage.create({
          data: { mealLogId: mealLog.id, inventoryItemId: batch.id, quantityUsed: used },
        });
        const remaining = available - used;
        await tx.inventoryItem.update({
          where: { id: batch.id, userId },
          data: { quantity: Math.max(remaining, 0), status: remaining <= 0 ? "DEPLETED" : "ACTIVE" },
        });
        needed -= used;
      }
    }

    await tx.recipe.update({
      where: { id: data.recipeId, userId },
      data: { lastCookedAt: new Date(), timesCooked: { increment: 1 } },
    });

    const leftover = data.portionsMade - data.portionsEatenNow;
    if (leftover > 0 && (data.destination === "FREEZER_BATCH" || data.destination === "FRIDGE_LEFTOVER")) {
      const storageLocation = data.destination === "FREEZER_BATCH" ? "FREEZER" : "FRIDGE";
      const shelfLifeDays = storageLocation === "FREEZER" ? FREEZER_BATCH_SHELF_LIFE_DAYS : FRIDGE_LEFTOVER_SHELF_LIFE_DAYS;
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() + shelfLifeDays);
      await tx.inventoryItem.create({
        data: {
          userId,
          kind: "PREPARED_BATCH",
          sourceRecipeId: data.recipeId,
          quantity: leftover,
          storageLocation,
          purchaseDate: new Date(),
          expirationDate,
        },
      });
    }

    return mealLog;
  });
}

export async function eatFromStock(data: { inventoryItemId: string; portions: number }) {
  const userId = await requireUserId();
  const item = await prisma.inventoryItem.findFirstOrThrow({ where: { id: data.inventoryItemId, userId } });
  return prisma.$transaction(async (tx) => {
    const mealLog = await tx.mealLog.create({
      data: {
        userId,
        recipeId: item.sourceRecipeId,
        portionsMade: 0,
        portionsEatenNow: data.portions,
        destination: "EATEN_NOW",
      },
    });
    await tx.mealLogIngredientUsage.create({
      data: { mealLogId: mealLog.id, inventoryItemId: item.id, quantityUsed: data.portions },
    });
    const remaining = Number(item.quantity) - data.portions;
    await tx.inventoryItem.update({
      where: { id: item.id, userId },
      data: { quantity: Math.max(remaining, 0), status: remaining <= 0 ? "DEPLETED" : "ACTIVE" },
    });
    return mealLog;
  });
}

export async function listMealLogHistory(limit = 50) {
  const userId = await requireUserId();
  return prisma.mealLog.findMany({
    where: { userId },
    include: { recipe: true },
    orderBy: { date: "desc" },
    take: limit,
  });
}