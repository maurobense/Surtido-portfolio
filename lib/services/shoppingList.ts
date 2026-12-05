import { requireUserId } from "../auth";
import { prisma } from "../db";
import { generateShoppingListFromCurrentPlan } from "./supplyPlanner";

export async function generateShoppingList(monthlyPlanId: string) {
  return generateShoppingListFromCurrentPlan(monthlyPlanId);
}

export async function getShoppingList(id: string) {
  const userId = await requireUserId();
  return prisma.shoppingList.findFirst({
    where: { id, userId },
    include: {
      items: {
        include: { ingredient: true },
        orderBy: [{ buyAfter: "asc" }, { ingredient: { name: "asc" } }],
      },
      purchases: { include: { items: true } },
      monthlyPlan: {
        include: {
          plannedRecipes: {
            include: { recipe: true },
            orderBy: { recipe: { name: "asc" } },
          },
        },
      },
    },
  });
}

export async function toggleItemPurchased(itemId: string, purchased: boolean) {
  const userId = await requireUserId();
  const result = await prisma.shoppingListItem.updateMany({
    where: { id: itemId, shoppingList: { userId } },
    data: { purchased },
  });
  if (result.count !== 1) throw new Error("Item de compra no encontrado.");
  return result;
}

export async function markShoppingListDone(id: string) {
  const userId = await requireUserId();
  return prisma.shoppingList.update({ where: { id, userId }, data: { status: "DONE" } });
}