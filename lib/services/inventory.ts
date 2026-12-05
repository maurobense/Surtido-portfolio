import type { FoodCategory, InventoryKind, StorageLocation } from "@prisma/client";
import { requireUserId } from "../auth";
import { prisma } from "../db";

export const FRIDGE_LEFTOVER_SHELF_LIFE_DAYS = 4;
export const FREEZER_BATCH_SHELF_LIFE_DAYS = 90;

export async function listInventory(filters?: {
  storageLocation?: StorageLocation;
  category?: FoodCategory;
  kind?: InventoryKind;
  includeInactive?: boolean;
}) {
  const userId = await requireUserId();
  return prisma.inventoryItem.findMany({
    where: {
      userId,
      storageLocation: filters?.storageLocation,
      kind: filters?.kind,
      status: filters?.includeInactive ? undefined : "ACTIVE",
      ingredient: filters?.category ? { category: filters.category } : undefined,
    },
    include: { ingredient: true, sourceRecipe: true },
    orderBy: [{ expirationDate: "asc" }, { createdAt: "asc" }],
  });
}

export async function listDiscardedInventory(limit = 30) {
  const userId = await requireUserId();
  return prisma.inventoryItem.findMany({
    where: { userId, status: "DISCARDED" },
    include: { ingredient: true, sourceRecipe: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getExpiringSoon(withinDays: number) {
  const userId = await requireUserId();
  const limit = new Date();
  limit.setDate(limit.getDate() + withinDays);
  limit.setHours(23, 59, 59, 999);
  return prisma.inventoryItem.findMany({
    where: { userId, status: "ACTIVE", expirationDate: { not: null, lte: limit } },
    include: { ingredient: true, sourceRecipe: true },
    orderBy: { expirationDate: "asc" },
  });
}

export async function getFreezerBatchTotalPortions() {
  const userId = await requireUserId();
  const batches = await prisma.inventoryItem.findMany({
    where: { userId, kind: "PREPARED_BATCH", storageLocation: "FREEZER", status: "ACTIVE" },
  });
  return batches.reduce((sum, batch) => sum + Number(batch.quantity), 0);
}

export async function getActiveStockTotals(userId: string, ingredientIds: string[]): Promise<Map<string, number>> {
  if (ingredientIds.length === 0) return new Map();
  const rows = await prisma.inventoryItem.groupBy({
    by: ["ingredientId"],
    where: { userId, ingredientId: { in: ingredientIds }, kind: "RAW_INGREDIENT", status: "ACTIVE" },
    _sum: { quantity: true },
  });
  const totals = new Map<string, number>();
  for (const row of rows) {
    if (!row.ingredientId) continue;
    totals.set(row.ingredientId, Number(row._sum.quantity ?? 0));
  }
  return totals;
}

export async function getPreparedBatchTotalsBySourceRecipe(): Promise<Map<string, number>> {
  const userId = await requireUserId();
  const batches = await prisma.inventoryItem.findMany({
    where: { userId, kind: "PREPARED_BATCH", status: "ACTIVE", sourceRecipeId: { not: null } },
  });
  const totals = new Map<string, number>();
  for (const batch of batches) {
    if (!batch.sourceRecipeId) continue;
    totals.set(batch.sourceRecipeId, (totals.get(batch.sourceRecipeId) ?? 0) + Number(batch.quantity));
  }
  return totals;
}

export async function createInventoryLot(data: {
  ingredientId: string;
  quantity: number;
  storageLocation: StorageLocation;
  purchaseDate?: Date;
  expirationDate?: Date | null;
  cost?: number | null;
  notes?: string | null;
}) {
  const userId = await requireUserId();
  const ingredient = await prisma.ingredient.findFirst({ where: { id: data.ingredientId, userId }, select: { id: true } });
  if (!ingredient) throw new Error("Ingrediente no encontrado.");
  return prisma.inventoryItem.create({
    data: {
      userId,
      kind: "RAW_INGREDIENT",
      ingredientId: data.ingredientId,
      quantity: data.quantity,
      storageLocation: data.storageLocation,
      purchaseDate: data.purchaseDate ?? new Date(),
      expirationDate: data.expirationDate ?? null,
      cost: data.cost ?? null,
      notes: data.notes ?? null,
    },
  });
}

export async function createPreparedBatch(data: {
  sourceRecipeId: string | null;
  quantity: number;
  storageLocation: "FREEZER" | "FRIDGE";
  notes?: string | null;
}) {
  const userId = await requireUserId();
  if (data.sourceRecipeId) {
    const recipe = await prisma.recipe.findFirst({ where: { id: data.sourceRecipeId, userId }, select: { id: true } });
    if (!recipe) throw new Error("Receta no encontrada.");
  }
  const shelfLifeDays = data.storageLocation === "FREEZER" ? FREEZER_BATCH_SHELF_LIFE_DAYS : FRIDGE_LEFTOVER_SHELF_LIFE_DAYS;
  const expirationDate = new Date();
  expirationDate.setDate(expirationDate.getDate() + shelfLifeDays);
  return prisma.inventoryItem.create({
    data: {
      userId,
      kind: "PREPARED_BATCH",
      sourceRecipeId: data.sourceRecipeId,
      quantity: data.quantity,
      storageLocation: data.storageLocation,
      purchaseDate: new Date(),
      expirationDate,
      notes: data.notes ?? null,
    },
  });
}

export async function updateInventoryItem(
  id: string,
  data: Partial<{
    quantity: number;
    storageLocation: StorageLocation;
    expirationDate: Date | null;
    cost: number | null;
    notes: string | null;
  }>
) {
  const userId = await requireUserId();
  return prisma.inventoryItem.update({ where: { id, userId }, data });
}

export async function discardInventoryItem(id: string) {
  const userId = await requireUserId();
  return prisma.inventoryItem.update({ where: { id, userId }, data: { status: "DISCARDED" } });
}

export async function consumeFromLot(id: string, quantity: number) {
  const userId = await requireUserId();
  const item = await prisma.inventoryItem.findFirstOrThrow({ where: { id, userId } });
  const remaining = Number(item.quantity) - quantity;
  return prisma.inventoryItem.update({
    where: { id, userId },
    data: { quantity: Math.max(remaining, 0), status: remaining <= 0 ? "DEPLETED" : "ACTIVE" },
  });
}