import type { FoodCategory, Unit } from "@prisma/client";
import { requireUserId } from "../auth";
import { prisma } from "../db";

export async function listIngredients(search?: string) {
  const userId = await requireUserId();
  return prisma.ingredient.findMany({
    where: {
      userId,
      name: search ? { contains: search, mode: "insensitive" } : undefined,
    },
    orderBy: { name: "asc" },
  });
}

export async function getIngredient(id: string) {
  const userId = await requireUserId();
  return prisma.ingredient.findFirst({ where: { id, userId } });
}

export async function createIngredient(data: {
  name: string;
  category: FoodCategory;
  defaultUnit: Unit;
  typicalShelfLifeDays?: number | null;
  referenceUnitCost?: number | null;
}) {
  const userId = await requireUserId();
  return prisma.ingredient.create({
    data: {
      userId,
      name: data.name.trim(),
      category: data.category,
      defaultUnit: data.defaultUnit,
      typicalShelfLifeDays: data.typicalShelfLifeDays ?? null,
      referenceUnitCost: data.referenceUnitCost ?? null,
    },
  });
}

/** Busca un ingrediente por nombre exacto (case-insensitive); si no existe, lo crea. */
export async function findOrCreateIngredient(data: {
  name: string;
  category: FoodCategory;
  defaultUnit: Unit;
  typicalShelfLifeDays?: number | null;
}) {
  const userId = await requireUserId();
  const name = data.name.trim();
  const existing = await prisma.ingredient.findFirst({
    where: { userId, name: { equals: name, mode: "insensitive" } },
  });
  if (existing) return existing;
  return prisma.ingredient.create({
    data: {
      userId,
      name,
      category: data.category,
      defaultUnit: data.defaultUnit,
      typicalShelfLifeDays: data.typicalShelfLifeDays ?? null,
    },
  });
}

export async function updateIngredientCost(id: string, unitCost: number) {
  const userId = await requireUserId();
  return prisma.ingredient.update({
    where: { id, userId },
    data: { referenceUnitCost: unitCost },
  });
}

/** Básicos de despensa: se suman siempre a la lista de compras, sin depender de ninguna receta. */
export async function listStapleItems() {
  const userId = await requireUserId();
  return prisma.ingredient.findMany({ where: { userId, isStaple: true }, orderBy: { name: "asc" } });
}

export async function setStapleItem(ingredientId: string, quantity: number) {
  const userId = await requireUserId();
  return prisma.ingredient.update({
    where: { id: ingredientId, userId },
    data: { isStaple: true, stapleQuantity: quantity },
  });
}

export async function removeStapleItem(ingredientId: string) {
  const userId = await requireUserId();
  return prisma.ingredient.update({
    where: { id: ingredientId, userId },
    data: { isStaple: false, stapleQuantity: null },
  });
}

/** Códigos de barra: se enseñan por cuenta y nunca se comparten con otro inventario. */
export async function findIngredientByBarcode(barcode: string) {
  const userId = await requireUserId();
  return prisma.ingredient.findFirst({ where: { userId, barcode } });
}

export async function teachIngredientBarcode(ingredientId: string, barcode: string) {
  const userId = await requireUserId();
  const [clash, current] = await Promise.all([
    prisma.ingredient.findFirst({ where: { userId, barcode } }),
    prisma.ingredient.findFirst({ where: { id: ingredientId, userId } }),
  ]);
  if (!current) throw new Error("Ingrediente no encontrado.");
  if (clash && clash.id !== ingredientId) return clash;
  if (current.barcode) return current;
  return prisma.ingredient.update({ where: { id: ingredientId, userId }, data: { barcode } });
}

/** Reduce los ingredientes a campos serializables para componentes cliente. */
export function toIngredientOptions(
  ingredients: { id: string; name: string; category: FoodCategory; defaultUnit: Unit; referenceUnitCost?: unknown }[]
) {
  return ingredients.map((ingredient) => ({
    id: ingredient.id,
    name: ingredient.name,
    category: ingredient.category,
    defaultUnit: ingredient.defaultUnit,
    referenceUnitCost: ingredient.referenceUnitCost != null ? Number(ingredient.referenceUnitCost) : null,
  }));
}