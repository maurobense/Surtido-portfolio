import type { PlanCadence } from "@prisma/client";
import { requireUserId } from "../auth";
import { prisma } from "../db";
import { startOfMonth } from "../format";

export async function getPlanForMonth(monthStart: Date) {
  const userId = await requireUserId();
  return prisma.monthlyPlan.findUnique({
    where: { userId_monthStart: { userId, monthStart: startOfMonth(monthStart) } },
    include: {
      plannedRecipes: {
        include: {
          recipe: {
            include: {
              ingredients: { include: { ingredient: true } },
              components: { include: { componentRecipe: { include: { ingredients: { include: { ingredient: true } } } } } },
            },
          },
        },
        orderBy: { recipe: { name: "asc" } },
      },
      shoppingLists: {
        include: {
          items: {
            include: { ingredient: true },
            orderBy: [{ buyAfter: "asc" }, { ingredient: { name: "asc" } }],
          },
          purchases: { include: { items: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function getOrCreatePlanForMonth(monthStart: Date, budgetAmount = 0) {
  const userId = await requireUserId();
  const normalized = startOfMonth(monthStart);
  const existing = await prisma.monthlyPlan.findUnique({
    where: { userId_monthStart: { userId, monthStart: normalized } },
  });
  if (existing) return existing;
  return prisma.monthlyPlan.create({ data: { userId, monthStart: normalized, budgetAmount } });
}

export async function setBudget(planId: string, budgetAmount: number, deliveryBaselineEstimate?: number | null) {
  const userId = await requireUserId();
  return prisma.monthlyPlan.update({
    where: { id: planId, userId },
    data: { budgetAmount, deliveryBaselineEstimate: deliveryBaselineEstimate ?? undefined },
  });
}

export async function configurePlan(
  planId: string,
  data: {
    budgetAmount: number;
    cadence: PlanCadence;
    householdSize: number;
    deliveryBaselineEstimate?: number | null;
  }
) {
  const userId = await requireUserId();
  return prisma.monthlyPlan.update({
    where: { id: planId, userId },
    data: {
      budgetAmount: Math.max(data.budgetAmount, 0),
      cadence: data.cadence,
      householdSize: Math.max(1, Math.min(8, Math.round(data.householdSize))),
      deliveryBaselineEstimate: data.deliveryBaselineEstimate ?? undefined,
      status: "PLANNING",
    },
  });
}

export async function addPlannedRecipe(planId: string, recipeId: string, plannedBatches: number) {
  const userId = await requireUserId();
  const [plan, recipe] = await Promise.all([
    prisma.monthlyPlan.findFirst({ where: { id: planId, userId }, select: { id: true } }),
    prisma.recipe.findFirst({ where: { id: recipeId, userId }, select: { id: true } }),
  ]);
  if (!plan || !recipe) throw new Error("Plan o receta no encontrado.");
  return prisma.plannedRecipe.upsert({
    where: { monthlyPlanId_recipeId: { monthlyPlanId: planId, recipeId } },
    create: { monthlyPlanId: planId, recipeId, plannedBatches },
    update: { plannedBatches },
  });
}

export async function removePlannedRecipe(planId: string, recipeId: string) {
  const userId = await requireUserId();
  const plan = await prisma.monthlyPlan.findFirst({ where: { id: planId, userId }, select: { id: true } });
  if (!plan) throw new Error("Plan no encontrado.");
  return prisma.plannedRecipe.delete({
    where: { monthlyPlanId_recipeId: { monthlyPlanId: planId, recipeId } },
  });
}

export async function setPlanStatus(planId: string, status: "PLANNING" | "SHOPPING" | "ACTIVE" | "CLOSED") {
  const userId = await requireUserId();
  return prisma.monthlyPlan.update({ where: { id: planId, userId }, data: { status } });
}