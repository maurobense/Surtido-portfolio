"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FoodCategory, MealDestination, MealType, RecipePrepType, Unit } from "@prisma/client";
import { findOrCreateIngredient } from "../../../lib/services/ingredients";
import { createRecipe, deleteRecipe, setRecipeFavorite, updateRecipe } from "../../../lib/services/recipes";
import { cookRecipe } from "../../../lib/services/mealLog";

export interface RecipeIngredientRowInput {
  ingredientId: string | null;
  newIngredient?: {
    name: string;
    category: FoodCategory;
    defaultUnit: Unit;
    typicalShelfLifeDays: number | null;
  };
  quantity: number;
}

export interface RecipeComponentRowInput {
  componentRecipeId: string;
  portionsNeeded: number;
}

export interface SaveRecipeInput {
  id?: string;
  name: string;
  servings: number;
  prepType: RecipePrepType;
  tags: string[];
  instructions: string | null;
  estimatedMinutes: number | null;
  emoji: string | null;
  mealTypes: MealType[];
  ingredients: RecipeIngredientRowInput[];
  components: RecipeComponentRowInput[];
}

async function resolveIngredientRows(rows: RecipeIngredientRowInput[]) {
  const resolved = [];
  for (const row of rows) {
    let ingredientId = row.ingredientId;
    if (!ingredientId) {
      if (!row.newIngredient) throw new Error("Falta un ingrediente en la receta.");
      const ingredient = await findOrCreateIngredient(row.newIngredient);
      ingredientId = ingredient.id;
    }
    resolved.push({ ingredientId, quantity: row.quantity });
  }
  return resolved;
}

export async function saveRecipe(input: SaveRecipeInput) {
  if (input.ingredients.length === 0) throw new Error("La receta necesita al menos un ingrediente.");
  const ingredients = await resolveIngredientRows(input.ingredients);

  const data = {
    name: input.name,
    servings: input.servings,
    prepType: input.prepType,
    tags: input.tags,
    instructions: input.instructions,
    estimatedMinutes: input.estimatedMinutes,
    emoji: input.emoji,
    mealTypes: input.mealTypes,
    ingredients,
    components: input.components,
  };

  const recipe = input.id ? await updateRecipe(input.id, data) : await createRecipe(data);

  revalidatePath("/recetas");
  revalidatePath("/");
  redirect(`/recetas/${recipe.id}`);
}

export async function toggleRecipeFavorite(id: string, isFavorite: boolean) {
  await setRecipeFavorite(id, isFavorite);
  revalidatePath("/recetas");
  revalidatePath(`/recetas/${id}`);
  revalidatePath("/");
}

export async function removeRecipe(id: string) {
  await deleteRecipe(id);
  revalidatePath("/recetas");
  redirect("/recetas");
}

export async function logCookRecipe(input: {
  recipeId: string;
  portionsMade: number;
  portionsEatenNow: number;
  destination: MealDestination;
  ingredientOverrides?: Record<string, string>;
}) {
  await cookRecipe(input);
  revalidatePath("/recetas");
  revalidatePath("/inventario");
  revalidatePath("/historial");
  revalidatePath("/");
}

