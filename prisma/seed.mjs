import { PrismaClient } from "@prisma/client";
import { ingredients } from "./seed-data/ingredients.mjs";
import { inventory, preparedInventory } from "./seed-data/inventory.mjs";
import { recipesA } from "./seed-data/recipes-a.mjs";
import { recipesB } from "./seed-data/recipes-b.mjs";
import { recipesC } from "./seed-data/recipes-c.mjs";

const prisma = new PrismaClient();
const recipes = [...recipesA, ...recipesB, ...recipesC];
const DAY_MS = 24 * 60 * 60 * 1000;
const SEED_USERNAME = (process.env.SEED_USERNAME ?? "admin").trim().toLowerCase();
const LEGACY_PASSWORD_MARKER = "!legacy-app-password!";

const favoriteRecipes = new Set([
  "Arroz con pollo y verduras",
  "Curry de garbanzos y calabaza",
  "Lentejas estofadas con verduras",
  "Milanesas de pollo al horno",
  "Pasta con atún y tomate",
  "Tarta de espinaca y ricota",
]);

function assertUnique(values, label) {
  const seen = new Set();
  const duplicates = new Set();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  if (duplicates.size > 0) {
    throw new Error(label + " duplicados: " + Array.from(duplicates).join(", "));
  }
}

function validateSeed() {
  assertUnique(ingredients.map((item) => item.name), "Ingredientes");
  assertUnique(recipes.map((item) => item.name), "Recetas");

  const missingPrices = ingredients.filter((item) =>
    !item.referenceUnitCost || !item.priceSourceUrl || !item.priceCheckedAt
  );
  if (missingPrices.length > 0) {
    throw new Error("Faltan precios de Géant: " + missingPrices.map((item) => item.name).join(", "));
  }

  const ingredientNames = new Set(ingredients.map((item) => item.name));
  const missing = new Set();
  for (const recipe of recipes) {
    for (const row of recipe.ingredients) {
      if (!ingredientNames.has(row.name)) missing.add(row.name);
    }
  }
  for (const lot of inventory) {
    if (!ingredientNames.has(lot.name)) missing.add(lot.name);
  }

  if (missing.size > 0) {
    throw new Error("Faltan ingredientes en el catálogo: " + Array.from(missing).sort().join(", "));
  }
}

function dateFromToday(days) {
  const value = new Date();
  value.setHours(12, 0, 0, 0);
  value.setTime(value.getTime() + days * DAY_MS);
  return value;
}

async function ensureSeedUser() {
  return prisma.user.upsert({
    where: { username: SEED_USERNAME },
    create: {
      username: SEED_USERNAME,
      displayName: process.env.SEED_DISPLAY_NAME ?? "Administrador",
      passwordHash: process.env.APP_PASSWORD_HASH ?? LEGACY_PASSWORD_MARKER,
      isCatalogSource: true,
    },
    update: { isCatalogSource: true },
  });
}

async function seedIngredients(userId) {
  for (const data of ingredients) {
    await prisma.ingredient.upsert({
      where: { userId_name: { userId, name: data.name } },
      create: { ...data, userId },
      update: {
        category: data.category,
        defaultUnit: data.defaultUnit,
        typicalShelfLifeDays: data.typicalShelfLifeDays,
        referenceUnitCost: data.referenceUnitCost,
        priceSourceName: data.priceSourceName,
        priceSourceProduct: data.priceSourceProduct,
        priceSourceUrl: data.priceSourceUrl,
        pricePackageLabel: data.pricePackageLabel,
        purchaseUnitQuantity: data.purchaseUnitQuantity,
        soldByWeight: data.soldByWeight,
        priceCheckedAt: data.priceCheckedAt,      },
    });
  }

  return prisma.ingredient.findMany({ where: { userId } });
}

async function seedRecipes(userId, ingredientByName) {
  const existingRecipes = await prisma.recipe.findMany({
    where: { userId },
    select: { id: true, name: true },
  });
  const existingByName = new Map(existingRecipes.map((item) => [item.name, item]));

  for (const data of recipes) {
    const ingredientRows = data.ingredients.map((row) => {
      const ingredient = ingredientByName.get(row.name);
      if (!ingredient) throw new Error("No se encontró " + row.name + " para " + data.name);
      return { ingredientId: ingredient.id, quantity: row.quantity };
    });

    const recipeData = {
      name: data.name,
      emoji: data.emoji,
      servings: data.servings,
      prepType: data.prepType,
      tags: data.tags,
      estimatedMinutes: data.estimatedMinutes,
      instructions: data.instructions,
      isFavorite: favoriteRecipes.has(data.name),
    };
    const existing = existingByName.get(data.name);

    if (existing) {
      await prisma.$transaction(async (tx) => {
        await tx.recipeIngredient.deleteMany({ where: { recipeId: existing.id } });
        await tx.recipe.update({
          where: { id: existing.id, userId },
          data: {
            ...recipeData,
            ingredients: { create: ingredientRows },
          },
        });
      });
    } else {
      const created = await prisma.recipe.create({
        data: {
          userId,
          ...recipeData,
          ingredients: { create: ingredientRows },
        },
      });
      existingByName.set(created.name, { id: created.id, name: created.name });
    }
  }

  return prisma.recipe.findMany({ where: { userId }, select: { id: true, name: true } });
}

async function replaceInventory(userId, ingredientByName, recipeByName) {
  const removed = await prisma.$transaction(async (tx) => {
    await tx.mealLogIngredientUsage.deleteMany({ where: { inventoryItem: { userId } } });
    return tx.inventoryItem.deleteMany({ where: { userId } });
  });

  await prisma.inventoryItem.createMany({
    data: inventory.map((lot) => {
      const ingredient = ingredientByName.get(lot.name);
      if (!ingredient) throw new Error("No se encontró " + lot.name + " para inventario");
      return {
        userId,
        kind: "RAW_INGREDIENT",
        ingredientId: ingredient.id,
        quantity: lot.quantity,
        storageLocation: lot.storageLocation,
        purchaseDate: dateFromToday(-lot.purchasedDaysAgo),
        expirationDate: dateFromToday(lot.expiresInDays),
        cost: Math.round(Number(ingredient.referenceUnitCost) * lot.quantity * 100) / 100,
        notes: lot.notes,
        status: "ACTIVE",
      };
    }),
  });

  await prisma.inventoryItem.createMany({
    data: preparedInventory.map((lot) => {
      const recipe = recipeByName.get(lot.recipeName);
      if (!recipe) throw new Error("No se encontró " + lot.recipeName + " para lote preparado");
      return {
        userId,
        kind: "PREPARED_BATCH",
        sourceRecipeId: recipe.id,
        quantity: lot.quantity,
        storageLocation: lot.storageLocation,
        purchaseDate: dateFromToday(0),
        expirationDate: dateFromToday(lot.expiresInDays),
        notes: lot.notes,
        status: "ACTIVE",
      };
    }),
  });

  return removed.count;
}

async function ensureUsefulCurrentPlan(userId) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const current = await prisma.monthlyPlan.findUnique({
    where: { userId_monthStart: { userId, monthStart } },
  });

  if (!current) {
    await prisma.monthlyPlan.create({
      data: {
        userId,
        monthStart,
        budgetAmount: 12000,
        cadence: "MONTHLY",
        householdSize: 1,
      },
    });
    return;
  }

  if (Number(current.budgetAmount) <= 0) {
    await prisma.monthlyPlan.update({
      where: { id: current.id },
      data: { budgetAmount: 12000 },
    });
  }
}

async function main() {
  validateSeed();
  const seedUser = await ensureSeedUser();

  console.log("Cargando " + ingredients.length + " ingredientes...");
  const ingredientRows = await seedIngredients(seedUser.id);
  const ingredientByName = new Map(ingredientRows.map((item) => [item.name, item]));

  console.log("Cargando " + recipes.length + " recetas...");
  const recipeRows = await seedRecipes(seedUser.id, ingredientByName);
  const recipeByName = new Map(recipeRows.map((item) => [item.name, item]));

  console.log("Reemplazando el inventario...");
  const removedInventory = await replaceInventory(seedUser.id, ingredientByName, recipeByName);
  await ensureUsefulCurrentPlan(seedUser.id);

  const finalCounts = await Promise.all([
    prisma.ingredient.count({ where: { userId: seedUser.id } }),
    prisma.recipe.count({ where: { userId: seedUser.id } }),
    prisma.inventoryItem.count({ where: { userId: seedUser.id } }),
  ]);

  console.log(
    JSON.stringify(
      {
        removedInventory,
        ingredients: finalCounts[0],
        recipes: finalCounts[1],
        inventoryItems: finalCounts[2],
      },
      null,
      2
    )
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
