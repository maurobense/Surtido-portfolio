// Borra los datos de uso de una sola cuenta y conserva su catálogo.
// Uso: npm run db:reset-usage -- nombre-de-usuario
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const username = String(process.argv[2] ?? process.env.RESET_USERNAME ?? "admin").trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) throw new Error(`No existe el usuario ${username}.`);

  const result = {};
  result.mealLogs = (await prisma.mealLog.deleteMany({ where: { userId: user.id } })).count;
  result.inventoryItems = (await prisma.inventoryItem.deleteMany({ where: { userId: user.id } })).count;
  result.purchases = (await prisma.purchase.deleteMany({ where: { userId: user.id } })).count;
  result.shoppingLists = (await prisma.shoppingList.deleteMany({ where: { userId: user.id } })).count;
  result.monthlyPlans = (await prisma.monthlyPlan.deleteMany({ where: { userId: user.id } })).count;
  result.deliveryLogs = (await prisma.deliveryLog.deleteMany({ where: { userId: user.id } })).count;

  const resetRecipes = await prisma.recipe.updateMany({
    where: { userId: user.id },
    data: { timesCooked: 0, lastCookedAt: null, isFavorite: false },
  });
  result.recipesReset = resetRecipes.count;

  const finalCounts = {
    ingredients: await prisma.ingredient.count({ where: { userId: user.id } }),
    recipes: await prisma.recipe.count({ where: { userId: user.id } }),
  };
  console.log(JSON.stringify({ username, removed: result, remaining: finalCounts }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });