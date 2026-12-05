"use server";

import { revalidatePath } from "next/cache";
import type { FoodCategory, StorageLocation, Unit } from "@prisma/client";
import { findOrCreateIngredient, updateIngredientCost } from "../../../lib/services/ingredients";
import {
  createInventoryLot,
  discardInventoryItem,
  updateInventoryItem,
} from "../../../lib/services/inventory";
import { parseDateOnly } from "../../../lib/format";

export interface AddLotInput {
  ingredientId: string | null;
  newIngredient?: {
    name: string;
    category: FoodCategory;
    defaultUnit: Unit;
    typicalShelfLifeDays: number | null;
  };
  quantity: number;
  storageLocation: StorageLocation;
  purchaseDate?: string;
  expirationDate?: string | null;
  cost?: number | null;
  notes?: string | null;
}

export async function addLot(input: AddLotInput) {
  let ingredientId = input.ingredientId;
  if (!ingredientId) {
    if (!input.newIngredient) throw new Error("Falta el ingrediente.");
    const ingredient = await findOrCreateIngredient(input.newIngredient);
    ingredientId = ingredient.id;
  }

  await createInventoryLot({
    ingredientId,
    quantity: input.quantity,
    storageLocation: input.storageLocation,
    purchaseDate: input.purchaseDate ? parseDateOnly(input.purchaseDate) : new Date(),
    expirationDate: input.expirationDate ? parseDateOnly(input.expirationDate) : null,
    cost: input.cost ?? null,
    notes: input.notes ?? null,
  });

  if (input.cost && input.quantity > 0) {
    await updateIngredientCost(ingredientId, input.cost / input.quantity);
  }

  revalidatePath("/inventario");
  revalidatePath("/");
}

export async function discardLot(id: string) {
  await discardInventoryItem(id);
  revalidatePath("/inventario");
  revalidatePath("/");
}

export async function updateLotQuantity(id: string, quantity: number) {
  await updateInventoryItem(id, { quantity });
  revalidatePath("/inventario");
  revalidatePath("/");
}

export async function moveLot(id: string, storageLocation: StorageLocation) {
  await updateInventoryItem(id, { storageLocation });
  revalidatePath("/inventario");
  revalidatePath("/");
}
