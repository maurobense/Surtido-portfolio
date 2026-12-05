"use server";

import { revalidatePath } from "next/cache";
import type { FoodCategory, Unit } from "@prisma/client";
import { findIngredientByBarcode, findOrCreateIngredient, teachIngredientBarcode } from "../../../lib/services/ingredients";
import { lookupOpenFoodFacts } from "../../../lib/services/openFoodFacts";
import { markShoppingListDone, toggleItemPurchased } from "../../../lib/services/shoppingList";
import { recordPurchase } from "../../../lib/services/purchases";

export interface BarcodeLookupResult {
  matchedIngredient: { id: string; name: string; category: FoodCategory; defaultUnit: Unit } | null;
  suggestion: { name: string; brand: string | null } | null;
}

export async function lookupBarcode(barcode: string): Promise<BarcodeLookupResult> {
  const existing = await findIngredientByBarcode(barcode);
  if (existing) {
    return {
      matchedIngredient: { id: existing.id, name: existing.name, category: existing.category, defaultUnit: existing.defaultUnit },
      suggestion: null,
    };
  }
  const suggestion = await lookupOpenFoodFacts(barcode);
  return { matchedIngredient: null, suggestion };
}

export async function toggleItem(itemId: string, purchased: boolean) {
  await toggleItemPurchased(itemId, purchased);
  revalidatePath("/compras", "layout");
}

export interface PurchaseRowInput {
  shoppingListItemId?: string | null;
  ingredientId: string | null;
  newIngredient?: {
    name: string;
    category: FoodCategory;
    defaultUnit: Unit;
    typicalShelfLifeDays: number | null;
  };
  description?: string | null;
  quantity: number;
  cost: number;
  /** Si esta fila vino de un escaneo sin reconocer, se enseña una vez que el ingrediente queda resuelto. */
  scannedBarcode?: string | null;
}

export async function submitPurchase(input: {
  shoppingListId: string;
  store: string | null;
  notes: string | null;
  items: PurchaseRowInput[];
}) {
  const resolvedItems = [];
  for (const row of input.items) {
    let ingredientId = row.ingredientId;
    if (!ingredientId && row.newIngredient) {
      const ingredient = await findOrCreateIngredient(row.newIngredient);
      ingredientId = ingredient.id;
    }
    if (ingredientId && row.scannedBarcode) {
      await teachIngredientBarcode(ingredientId, row.scannedBarcode);
    }
    resolvedItems.push({
      ingredientId,
      description: row.description ?? null,
      quantity: row.quantity,
      cost: row.cost,
      shoppingListItemId: row.shoppingListItemId ?? null,
    });
  }

  await recordPurchase({
    shoppingListId: input.shoppingListId,
    store: input.store,
    notes: input.notes,
    items: resolvedItems,
  });

  revalidatePath(`/compras/${input.shoppingListId}`);
  revalidatePath("/surtido");
  revalidatePath("/inventario");
  revalidatePath("/presupuesto");
  revalidatePath("/");
}

export async function markListDone(shoppingListId: string) {
  await markShoppingListDone(shoppingListId);
  revalidatePath(`/compras/${shoppingListId}`);
  revalidatePath("/surtido");
}
