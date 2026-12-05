import { requireUserId } from "../auth";
import { prisma } from "../db";

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function daysAgo(days: number, from: Date): Date {
  const date = new Date(from);
  date.setDate(date.getDate() - days);
  return date;
}

export interface StreakResult {
  current: number;
  status: "empty" | "active" | "milestone" | "broken";
  brokenAt?: number;
}

const MILESTONES = [7, 14, 30, 60, 100, 150, 200, 365];

function walkStreak(isGood: (date: Date) => boolean): StreakResult {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let current = 0;
  let cursor = new Date(today);
  while (isGood(cursor)) {
    current += 1;
    cursor = daysAgo(1, cursor);
  }
  if (current > 0) return { current, status: MILESTONES.includes(current) ? "milestone" : "active" };

  cursor = daysAgo(1, today);
  let broken = 0;
  while (isGood(cursor)) {
    broken += 1;
    cursor = daysAgo(1, cursor);
  }
  return broken > 0 ? { current: 0, status: "broken", brokenAt: broken } : { current: 0, status: "empty" };
}

export async function getHomeCookedStreak(): Promise<StreakResult> {
  const userId = await requireUserId();
  const logs = await prisma.mealLog.findMany({
    where: { userId },
    select: { date: true },
    take: 1000,
    orderBy: { date: "desc" },
  });
  if (logs.length === 0) return { current: 0, status: "empty" };
  const goodDays = new Set(logs.map((log) => toDateKey(log.date)));
  return walkStreak((date) => goodDays.has(toDateKey(date)));
}

export async function getNoDeliveryStreak(): Promise<StreakResult> {
  const userId = await requireUserId();
  const [firstMealLog, firstPurchase, deliveryLogs] = await Promise.all([
    prisma.mealLog.findFirst({ where: { userId }, select: { date: true }, orderBy: { date: "asc" } }),
    prisma.purchase.findFirst({ where: { userId }, select: { purchaseDate: true }, orderBy: { purchaseDate: "asc" } }),
    prisma.deliveryLog.findMany({ where: { userId }, select: { date: true } }),
  ]);
  const candidates = [firstMealLog?.date, firstPurchase?.purchaseDate, ...deliveryLogs.map((row) => row.date)].filter(
    (date): date is Date => Boolean(date)
  );
  if (candidates.length === 0) return { current: 0, status: "empty" };

  const anchor = candidates.reduce((minimum, date) => date < minimum ? date : minimum);
  anchor.setHours(0, 0, 0, 0);
  const badDays = new Set(deliveryLogs.map((row) => toDateKey(row.date)));
  return walkStreak((date) => {
    const day = new Date(date);
    day.setHours(0, 0, 0, 0);
    return day >= anchor && !badDays.has(toDateKey(day));
  });
}