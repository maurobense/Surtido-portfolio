import type { FoodCategory, StorageLocation } from "@prisma/client";
import { requireUserId } from "../auth";
import { prisma } from "../db";

function defaultStorageForCategory(category: FoodCategory): StorageLocation {
  switch (category) {
    case "FRESH":
      return "FRIDGE";
    case "FROZEN":
      return "FREEZER";
    default:
      return "PANTRY_SHELF";
  }
}

export interface PurchaseItemInput {
  ingredientId?: string | null;
  description?: string | null;
  quantity: number;
  cost: number;
  shoppingListItemId?: string | null;
}

export async function recordPurchase(data: {
  shoppingListId?: string | null;
  store?: string | null;
  notes?: string | null;
  items: PurchaseItemInput[];
}) {
  const userId = await requireUserId();
  const totalCost = data.items.reduce((sum, item) => sum + item.cost, 0);
  const ingredientIds = [...new Set(data.items.flatMap((item) => item.ingredientId ? [item.ingredientId] : []))];
  const listItemIds = [...new Set(data.items.flatMap((item) => item.shoppingListItemId ? [item.shoppingListItemId] : []))];

  return prisma.$transaction(async (tx) => {
    if (data.shoppingListId) {
      const list = await tx.shoppingList.findFirst({ where: { id: data.shoppingListId, userId }, select: { id: true } });
      if (!list) throw new Error("Lista de compras no encontrada.");
    }
    const [ingredientCount, listItemCount] = await Promise.all([
      tx.ingredient.count({ where: { userId, id: { in: ingredientIds } } }),
      tx.shoppingListItem.count({ where: { id: { in: listItemIds }, shoppingList: { userId } } }),
    ]);
    if (ingredientCount !== ingredientIds.length) throw new Error("Hay ingredientes que no pertenecen a esta cuenta.");
    if (listItemCount !== listItemIds.length) throw new Error("Hay items que no pertenecen a esta cuenta.");

    const purchase = await tx.purchase.create({
      data: {
        userId,
        shoppingListId: data.shoppingListId ?? null,
        store: data.store ?? null,
        notes: data.notes ?? null,
        totalCost,
        items: {
          create: data.items.map((item) => ({
            ingredientId: item.ingredientId ?? null,
            description: item.description ?? null,
            quantity: item.quantity,
            cost: item.cost,
          })),
        },
      },
      include: { items: true },
    });

    for (const item of data.items) {
      if (item.ingredientId) {
        const ingredient = await tx.ingredient.findFirstOrThrow({ where: { id: item.ingredientId, userId } });
        const unitCost = item.quantity > 0 ? item.cost / item.quantity : 0;
        const purchaseDate = new Date();
        const expirationDate = ingredient.typicalShelfLifeDays
          ? new Date(purchaseDate.getTime() + ingredient.typicalShelfLifeDays * 86_400_000)
          : null;
        await tx.inventoryItem.create({
          data: {
            userId,
            kind: "RAW_INGREDIENT",
            ingredientId: item.ingredientId,
            quantity: item.quantity,
            storageLocation: defaultStorageForCategory(ingredient.category),
            purchaseDate,
            expirationDate,
            cost: item.cost,
          },
        });
        await tx.ingredient.update({
          where: { id: item.ingredientId, userId },
          data: { referenceUnitCost: unitCost },
        });
      }
      if (item.shoppingListItemId) {
        await tx.shoppingListItem.updateMany({
          where: { id: item.shoppingListItemId, shoppingList: { userId } },
          data: { purchased: true },
        });
      }
    }
    return purchase;
  });
}

export async function listPurchases(monthStart?: Date, monthEnd?: Date) {
  const userId = await requireUserId();
  return prisma.purchase.findMany({
    where: {
      userId,
      purchaseDate: monthStart && monthEnd ? { gte: monthStart, lt: monthEnd } : undefined,
    },
    include: { items: { include: { ingredient: true } } },
    orderBy: { purchaseDate: "desc" },
  });
}