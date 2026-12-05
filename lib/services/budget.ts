import { requireUserId } from "../auth";
import { prisma } from "../db";

export async function getMonthSpend(monthStart: Date, monthEnd: Date) {
  const userId = await requireUserId();
  const purchases = await prisma.purchase.findMany({
    where: { userId, purchaseDate: { gte: monthStart, lt: monthEnd } },
  });
  return purchases.reduce((sum, purchase) => sum + Number(purchase.totalCost), 0);
}

export async function getSpendByCategory(monthStart: Date, monthEnd: Date) {
  const userId = await requireUserId();
  const items = await prisma.purchaseItem.findMany({
    where: { purchase: { userId, purchaseDate: { gte: monthStart, lt: monthEnd } } },
    include: { ingredient: true },
  });

  const byCategory = new Map<string, number>();
  for (const item of items) {
    const key = item.ingredient?.category ?? "OTRO";
    byCategory.set(key, (byCategory.get(key) ?? 0) + Number(item.cost));
  }
  return byCategory;
}