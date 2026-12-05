CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isCatalogSource" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

INSERT INTO "User" (
    "id",
    "username",
    "displayName",
    "passwordHash",
    "isCatalogSource",
    "updatedAt"
) VALUES (
    'legacy-user',
    'admin',
    'Administrador',
    '!legacy-app-password!',
    true,
    CURRENT_TIMESTAMP
);

ALTER TABLE "Ingredient" ADD COLUMN "userId" TEXT NOT NULL DEFAULT 'legacy-user';
ALTER TABLE "Recipe" ADD COLUMN "userId" TEXT NOT NULL DEFAULT 'legacy-user';
ALTER TABLE "InventoryItem" ADD COLUMN "userId" TEXT NOT NULL DEFAULT 'legacy-user';
ALTER TABLE "MonthlyPlan" ADD COLUMN "userId" TEXT NOT NULL DEFAULT 'legacy-user';
ALTER TABLE "ShoppingList" ADD COLUMN "userId" TEXT NOT NULL DEFAULT 'legacy-user';
ALTER TABLE "Purchase" ADD COLUMN "userId" TEXT NOT NULL DEFAULT 'legacy-user';
ALTER TABLE "MealLog" ADD COLUMN "userId" TEXT NOT NULL DEFAULT 'legacy-user';
ALTER TABLE "DeliveryLog" ADD COLUMN "userId" TEXT NOT NULL DEFAULT 'legacy-user';

ALTER TABLE "Ingredient" ALTER COLUMN "userId" DROP DEFAULT;
ALTER TABLE "Recipe" ALTER COLUMN "userId" DROP DEFAULT;
ALTER TABLE "InventoryItem" ALTER COLUMN "userId" DROP DEFAULT;
ALTER TABLE "MonthlyPlan" ALTER COLUMN "userId" DROP DEFAULT;
ALTER TABLE "ShoppingList" ALTER COLUMN "userId" DROP DEFAULT;
ALTER TABLE "Purchase" ALTER COLUMN "userId" DROP DEFAULT;
ALTER TABLE "MealLog" ALTER COLUMN "userId" DROP DEFAULT;
ALTER TABLE "DeliveryLog" ALTER COLUMN "userId" DROP DEFAULT;

DROP INDEX IF EXISTS "Ingredient_name_key";
DROP INDEX IF EXISTS "Ingredient_barcode_key";
DROP INDEX IF EXISTS "MonthlyPlan_monthStart_key";
DROP INDEX IF EXISTS "DeliveryLog_date_key";

CREATE UNIQUE INDEX "Ingredient_userId_name_key" ON "Ingredient"("userId", "name");
CREATE UNIQUE INDEX "Ingredient_userId_barcode_key" ON "Ingredient"("userId", "barcode");
CREATE INDEX "Ingredient_userId_idx" ON "Ingredient"("userId");
CREATE UNIQUE INDEX "Recipe_userId_name_key" ON "Recipe"("userId", "name");
CREATE INDEX "Recipe_userId_idx" ON "Recipe"("userId");
CREATE INDEX "InventoryItem_userId_idx" ON "InventoryItem"("userId");
CREATE UNIQUE INDEX "MonthlyPlan_userId_monthStart_key" ON "MonthlyPlan"("userId", "monthStart");
CREATE INDEX "MonthlyPlan_userId_idx" ON "MonthlyPlan"("userId");
CREATE INDEX "ShoppingList_userId_idx" ON "ShoppingList"("userId");
CREATE INDEX "Purchase_userId_idx" ON "Purchase"("userId");
CREATE INDEX "MealLog_userId_idx" ON "MealLog"("userId");
CREATE UNIQUE INDEX "DeliveryLog_userId_date_key" ON "DeliveryLog"("userId", "date");
CREATE INDEX "DeliveryLog_userId_idx" ON "DeliveryLog"("userId");

ALTER TABLE "Ingredient" ADD CONSTRAINT "Ingredient_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MonthlyPlan" ADD CONSTRAINT "MonthlyPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ShoppingList" ADD CONSTRAINT "ShoppingList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MealLog" ADD CONSTRAINT "MealLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeliveryLog" ADD CONSTRAINT "DeliveryLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
