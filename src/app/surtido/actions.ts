"use server";

import type { PlanCadence } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addPlannedRecipe as addPlannedRecipeService,
  configurePlan,
  getOrCreatePlanForMonth,
  removePlannedRecipe as removePlannedRecipeService,
  setBudget as setBudgetService,
} from "../../../lib/services/monthlyPlan";
import { generateShoppingList } from "../../../lib/services/shoppingList";
import { generateSmartSupplyPlan } from "../../../lib/services/supplyPlanner";
import { findOrCreateIngredient, removeStapleItem, setStapleItem } from "../../../lib/services/ingredients";
import type { FoodCategory, Unit } from "@prisma/client";

const CADENCES = new Set<PlanCadence>(["WEEKLY", "BIWEEKLY", "MONTHLY"]);

export async function ensurePlan(monthStart: Date) {
  return getOrCreatePlanForMonth(monthStart);
}

export async function setPlanBudget(planId: string, formData: FormData) {
  const budgetAmount = Number(formData.get("budgetAmount") ?? 0);
  const deliveryRaw = formData.get("deliveryBaselineEstimate");
  const deliveryBaselineEstimate = deliveryRaw ? Number(deliveryRaw) : null;
  await setBudgetService(planId, budgetAmount, deliveryBaselineEstimate);
  revalidatePath("/surtido");
  revalidatePath("/");
}

export async function generateSmartPlanAction(
  planId: string,
  monthParam: string,
  formData: FormData
) {
  const cadenceRaw = String(formData.get("cadence") ?? "MONTHLY") as PlanCadence;
  const cadence = CADENCES.has(cadenceRaw) ? cadenceRaw : "MONTHLY";
  const budgetAmount = Math.max(Number(formData.get("budgetAmount") ?? 0), 0);
  const householdSize = Math.max(1, Math.min(8, Number(formData.get("householdSize") ?? 1)));
  const deliveryRaw = formData.get("deliveryBaselineEstimate");

  await configurePlan(planId, {
    budgetAmount,
    cadence,
    householdSize,
    deliveryBaselineEstimate: deliveryRaw ? Number(deliveryRaw) : null,
  });
  const result = await generateSmartSupplyPlan(planId);

  revalidatePath("/surtido");
  revalidatePath("/");
  redirect("/surtido?month=" + encodeURIComponent(monthParam) + "&list=" + result.listId);
}

export async function addPlannedRecipe(planId: string, recipeId: string, formData: FormData) {
  const batches = Number(formData.get("batches") ?? 1);
  if (batches <= 0) {
    await removePlannedRecipeService(planId, recipeId).catch(() => {});
  } else {
    await addPlannedRecipeService(planId, recipeId, batches);
  }
  revalidatePath("/surtido");
}

export async function removePlannedRecipe(planId: string, recipeId: string) {
  await removePlannedRecipeService(planId, recipeId);
  revalidatePath("/surtido");
}

export async function generateShoppingListAction(planId: string) {
  const list = await generateShoppingList(planId);
  revalidatePath("/surtido");
  redirect("/compras/" + list.id);
}

export interface SetStapleItemInput {
  ingredientId: string | null;
  newIngredient?: {
    name: string;
    category: FoodCategory;
    defaultUnit: Unit;
  };
  quantity: number;
}

export async function setStapleItemAction(input: SetStapleItemInput) {
  let ingredientId = input.ingredientId;
  if (!ingredientId) {
    if (!input.newIngredient) throw new Error("Falta el ingrediente.");
    const ingredient = await findOrCreateIngredient({
      name: input.newIngredient.name,
      category: input.newIngredient.category,
      defaultUnit: input.newIngredient.defaultUnit,
    });
    ingredientId = ingredient.id;
  }
  await setStapleItem(ingredientId, input.quantity);
  revalidatePath("/surtido");
}

export async function removeStapleItemAction(ingredientId: string) {
  await removeStapleItem(ingredientId);
  revalidatePath("/surtido");
}
