import type { Prisma } from "@prisma/client";
import { prisma } from "../db";

async function cloneCatalog(
  tx: Prisma.TransactionClient,
  sourceUserId: string,
  targetUserId: string
) {
  const [sourceIngredients, sourceRecipes] = await Promise.all([
    tx.ingredient.findMany({ where: { userId: sourceUserId } }),
    tx.recipe.findMany({
      where: { userId: sourceUserId },
      include: { ingredients: true, components: true },
    }),
  ]);

  if (sourceIngredients.length > 0) {
    await tx.ingredient.createMany({
      data: sourceIngredients.map((ingredient) => ({
        userId: targetUserId,
        name: ingredient.name,
        category: ingredient.category,
        defaultUnit: ingredient.defaultUnit,
        typicalShelfLifeDays: ingredient.typicalShelfLifeDays,
        referenceUnitCost: ingredient.referenceUnitCost,
        isStaple: false,
        stapleQuantity: null,
        priceSourceName: ingredient.priceSourceName,
        priceSourceProduct: ingredient.priceSourceProduct,
        priceSourceUrl: ingredient.priceSourceUrl,
        pricePackageLabel: ingredient.pricePackageLabel,
        purchaseUnitQuantity: ingredient.purchaseUnitQuantity,
        soldByWeight: ingredient.soldByWeight,
        priceCheckedAt: ingredient.priceCheckedAt,
        barcode: ingredient.barcode,
      })),
    });
  }

  const targetIngredients = await tx.ingredient.findMany({
    where: { userId: targetUserId },
    select: { id: true, name: true },
  });
  const sourceIngredientNameById = new Map(sourceIngredients.map((row) => [row.id, row.name]));
  const targetIngredientByName = new Map(targetIngredients.map((row) => [row.name, row.id]));

  if (sourceRecipes.length > 0) {
    await tx.recipe.createMany({
      data: sourceRecipes.map((recipe) => ({
        userId: targetUserId,
        name: recipe.name,
        servings: recipe.servings,
        prepType: recipe.prepType,
        tags: recipe.tags,
        instructions: recipe.instructions,
        estimatedMinutes: recipe.estimatedMinutes,
        emoji: recipe.emoji,
        isFavorite: false,
        mealTypes: recipe.mealTypes,
        lastCookedAt: null,
        timesCooked: 0,
      })),
    });
  }

  const targetRecipes = await tx.recipe.findMany({
    where: { userId: targetUserId },
    select: { id: true, name: true },
  });
  const sourceRecipeNameById = new Map(sourceRecipes.map((row) => [row.id, row.name]));
  const targetRecipeByName = new Map(targetRecipes.map((row) => [row.name, row.id]));

  const recipeIngredients = sourceRecipes.flatMap((recipe) => {
    const targetRecipeId = targetRecipeByName.get(recipe.name);
    if (!targetRecipeId) throw new Error(`No se pudo copiar la receta ${recipe.name}.`);
    return recipe.ingredients.map((row) => {
      const ingredientName = sourceIngredientNameById.get(row.ingredientId);
      const targetIngredientId = ingredientName ? targetIngredientByName.get(ingredientName) : null;
      if (!targetIngredientId) throw new Error(`No se pudo copiar un ingrediente de ${recipe.name}.`);
      return {
        recipeId: targetRecipeId,
        ingredientId: targetIngredientId,
        quantity: row.quantity,
      };
    });
  });
  if (recipeIngredients.length > 0) {
    await tx.recipeIngredient.createMany({ data: recipeIngredients });
  }

  const components = sourceRecipes.flatMap((recipe) => {
    const recipeId = targetRecipeByName.get(recipe.name);
    if (!recipeId) return [];
    return recipe.components.map((component) => {
      const componentName = sourceRecipeNameById.get(component.componentRecipeId);
      const componentRecipeId = componentName ? targetRecipeByName.get(componentName) : null;
      if (!componentRecipeId) throw new Error(`No se pudo copiar un componente de ${recipe.name}.`);
      return {
        recipeId,
        componentRecipeId,
        portionsNeeded: component.portionsNeeded,
      };
    });
  });
  if (components.length > 0) {
    await tx.recipeComponent.createMany({ data: components });
  }
}

export async function createUserWithCatalog(data: {
  username: string;
  displayName: string;
  passwordHash: string;
}) {
  return prisma.$transaction(async (tx) => {
    const source = await tx.user.findFirst({
      where: { isCatalogSource: true },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    const user = await tx.user.create({
      data: {
        username: data.username,
        displayName: data.displayName,
        passwordHash: data.passwordHash,
      },
    });
    if (source) await cloneCatalog(tx, source.id, user.id);
    return user;
  }, { maxWait: 10_000, timeout: 120_000 });
}
