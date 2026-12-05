import { requireUserId } from "../auth";
import { prisma } from "../db";

function startOfDay(date: Date): Date {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

export async function logDeliveryDay(date: Date, cost?: number | null, notes?: string | null) {
  const userId = await requireUserId();
  const day = startOfDay(date);
  return prisma.deliveryLog.upsert({
    where: { userId_date: { userId, date: day } },
    create: { userId, date: day, cost: cost ?? null, notes: notes ?? null },
    update: { cost: cost ?? null, notes: notes ?? null },
  });
}

export async function removeDeliveryLog(id: string) {
  const userId = await requireUserId();
  return prisma.deliveryLog.delete({ where: { id, userId } });
}

export async function listDeliveryLogsForMonth(monthStart: Date, monthEnd: Date) {
  const userId = await requireUserId();
  return prisma.deliveryLog.findMany({
    where: { userId, date: { gte: monthStart, lt: monthEnd } },
    orderBy: { date: "desc" },
  });
}

export async function getTodayDeliveryLog() {
  const userId = await requireUserId();
  const today = startOfDay(new Date());
  return prisma.deliveryLog.findUnique({ where: { userId_date: { userId, date: today } } });
}