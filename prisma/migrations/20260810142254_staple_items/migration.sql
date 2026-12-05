-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN     "isStaple" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stapleQuantity" DECIMAL(10,3);
