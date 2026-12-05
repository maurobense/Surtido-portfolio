"use server";

import { revalidatePath } from "next/cache";
import { eatFromStock } from "../../lib/services/mealLog";
import { logDeliveryDay, removeDeliveryLog } from "../../lib/services/deliveryLog";

export async function eatFromStockAction(inventoryItemId: string, portions: number) {
  await eatFromStock({ inventoryItemId, portions });
  revalidatePath("/");
  revalidatePath("/inventario");
  revalidatePath("/historial");
}

export async function logDeliveryTodayAction() {
  const log = await logDeliveryDay(new Date());
  revalidatePath("/");
  revalidatePath("/historial");
  revalidatePath("/presupuesto");
  return log.id;
}

export async function undoDeliveryTodayAction(id: string) {
  await removeDeliveryLog(id);
  revalidatePath("/");
  revalidatePath("/historial");
  revalidatePath("/presupuesto");
}
