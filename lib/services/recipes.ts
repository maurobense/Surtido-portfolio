import type { MealType, RecipePrepType } from "@prisma/client";
import { requireUserId } from "../auth";
import { prisma } from "../db";

const recipeInclude = {
  ingredients: { include: { ingredient: true } },
  components: { include: { componentRecipe: { include: { ingredients: { include: { ingredient: true } } } } } },
  usedAsComponentIn: { include: { recipe: true } },
} as const;

export async function listRecipes(search?: string) {
  const userId = await requireUserId();
  return prisma.recipe.findMany({
    where: {
      userId,
      name: search ? { contains: search, mode: "insensitive" } : undefined,
    },
    include: recipeInclude,
    orderBy: { name: "asc" },
  });
}

export async function getRecipe(id: string) {
  const userId = await requireUserId();
  return prisma.recipe.findFirst({ where: { id, userId }, include: recipeInclude });
}

export interface RecipeIngredientInput {
  ingredientId: string;
  quantity: number;
}

export interface RecipeComponentInput {
  componentRecipeId: string;
  portionsNeeded: number;
}

async function assertOwnedReferences(
  userId: string,
  ingredients: RecipeIngredientInput[],
  components: RecipeComponentInput[]
) {
  const ingredientIds = [...new Set(ingredients.map((row) => row.ingredientId))];
  const componentIds = [...new Set(components.map((row) => row.componentRecipeId))];
  const [ingredientCount, componentCount] = await Promise.all([
    prisma.ingredient.count({ where: { userId, id: { in: ingredientIds } } }),
    prisma.recipe.count({ where: { userId, id: { in: componentIds } } }),
  ]);
  if (ingredientCount !== ingredientIds.length) throw new Error("Hay ingredientes que no pertenecen a esta cuenta.");
  if (componentCount !== componentIds.length) throw new Error("Hay recetas componentes que no pertenecen a esta cuenta.");
}

export async function createRecipe(data: {
  name: string;
  servings: number;
  prepType: RecipePrepType;
  tags: string[];
  instructions?: string | null;
  estimatedMinutes?: number | null;
  emoji?: string | null;
  mealTypes?: MealType[];
  ingredients: RecipeIngredientInput[];
  components?: RecipeComponentInput[];
}) {
  const userId = await requireUserId();
  const components = data.components ?? [];
  await assertOwnedReferences(userId, data.ingredients, components);
  return prisma.recipe.create({
    data: {
      userId,
      name: data.name.trim(),
      servings: data.servings,
      prepType: data.prepType,
      tags: data.tags,
      instructions: data.instructions ?? null,
      estimatedMinutes: data.estimatedMinutes ?? null,
      emoji: data.emoji?.trim() || null,
      mealTypes: data.mealTypes ?? [],
      ingredients: {
        create: data.ingredients.map((row) => ({ ingredientId: row.ingredientId, quantity: row.quantity })),
      },
      components: {
        create: components.map((row) => ({
          componentRecipeId: row.componentRecipeId,
          portionsNeeded: row.portionsNeeded,
        })),
      },
    },
  });
}

export async function updateRecipe(
  id: string,
  data: {
    name: string;
    servings: number;
    prepType: RecipePrepType;
    tags: string[];
    instructions?: string | null;
    estimatedMinutes?: number | null;
    emoji?: string | null;
    mealTypes?: MealType[];
    ingredients: RecipeIngredientInput[];
    components?: RecipeComponentInput[];
  }
) {
  const userId = await requireUserId();
  const recipe = await prisma.recipe.findFirst({ where: { id, userId }, select: { id: true } });
  if (!recipe) throw new Error("Receta no encontrada.");
  const components = (data.components ?? []).filter((row) => row.componentRecipeId !== id);
  await assertOwnedReferences(userId, data.ingredients, components);

  return prisma.$transaction(async (tx) => {
    await tx.recipeIngredient.deleteMany({ where: { recipeId: id } });
    await tx.recipeComponent.deleteMany({ where: { recipeId: id } });
    return tx.recipe.update({
      where: { id, userId },
      data: {
        name: data.name.trim(),
        servings: data.servings,
        prepType: data.prepType,
        tags: data.tags,
        instructions: data.instructions ?? null,
        estimatedMinutes: data.estimatedMinutes ?? null,
        emoji: data.emoji?.trim() || null,
        mealTypes: data.mealTypes ?? [],
        ingredients: {
          create: data.ingredients.map((row) => ({ ingredientId: row.ingredientId, quantity: row.quantity })),
        },
        components: {
          create: components.map((row) => ({
            componentRecipeId: row.componentRecipeId,
            portionsNeeded: row.portionsNeeded,
          })),
        },
      },
    });
  });
}

export async function setRecipeFavorite(id: string, isFavorite: boolean) {
  const userId = await requireUserId();
  return prisma.recipe.update({ where: { id, userId }, data: { isFavorite } });
}

export async function deleteRecipe(id: string) {
  const userId = await requireUserId();
  return prisma.recipe.delete({ where: { id, userId } });
}

interface RecipeCostInput {
  servings: number;
  ingredients: { quantity: number | { toString(): string }; ingredient: { referenceUnitCost: number | { toString(): string } | null } }[];
  components?: { portionsNeeded: number; componentRecipe: RecipeCostInput }[];
}

export function costPerPortion(recipe: RecipeCostInput): number {
  return recipe.servings > 0 ? totalCost(recipe) / recipe.servings : 0;
}

export function totalCost(recipe: RecipeCostInput): number {
  const ingredientsCost = recipe.ingredients.reduce((sum, row) => {
    const unitCost = Number(row.ingredient.referenceUnitCost ?? 0);
    return sum + unitCost * Number(row.quantity);
  }, 0);
  const componentsCost = (recipe.components ?? []).reduce(
    (sum, component) => sum + costPerPortion(component.componentRecipe) * component.portionsNeeded,
    0
  );
  return ingredientsCost + componentsCost;
}