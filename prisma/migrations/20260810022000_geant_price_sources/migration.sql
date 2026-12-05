ALTER TABLE "Ingredient"
ADD COLUMN "priceSourceName" TEXT,
ADD COLUMN "priceSourceProduct" TEXT,
ADD COLUMN "priceSourceUrl" TEXT,
ADD COLUMN "pricePackageLabel" TEXT,
ADD COLUMN "priceCheckedAt" TIMESTAMP(3);
