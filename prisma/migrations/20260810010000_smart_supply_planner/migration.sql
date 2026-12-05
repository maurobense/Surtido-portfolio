-- CreateEnum
CREATE TYPE "PlanCadence" AS ENUM ('WEEKLY', 'BIWEEKLY', 'MONTHLY');

-- CreateEnum
CREATE TYPE "PurchaseTiming" AS ENUM ('STOCK_UP', 'FRESH_NOW', 'REFRESH_LATER');

-- AlterTable
ALTER TABLE "MonthlyPlan"
ADD COLUMN "cadence" "PlanCadence" NOT NULL DEFAULT 'MONTHLY',
ADD COLUMN "householdSize" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "ShoppingList"
ADD COLUMN "isSmart" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "estimatedCost" DECIMAL(10,2),
ADD COLUMN "targetPortions" INTEGER;

-- AlterTable
ALTER TABLE "ShoppingListItem"
ADD COLUMN "purchaseTiming" "PurchaseTiming" NOT NULL DEFAULT 'STOCK_UP',
ADD COLUMN "buyAfter" TIMESTAMP(3),
ADD COLUMN "reason" TEXT;

UPDATE "ShoppingListItem" AS item
SET "buyAfter" = list."createdAt"
FROM "ShoppingList" AS list
WHERE item."shoppingListId" = list."id";

ALTER TABLE "ShoppingListItem"
ALTER COLUMN "buyAfter" SET NOT NULL;

-- Replace the old one-row-per-ingredient constraint so fresh restocks can be scheduled.
DROP INDEX "ShoppingListItem_shoppingListId_ingredientId_key";
CREATE UNIQUE INDEX "ShoppingListItem_shoppingListId_ingredientId_buyAfter_key"
ON "ShoppingListItem"("shoppingListId", "ingredientId", "buyAfter");