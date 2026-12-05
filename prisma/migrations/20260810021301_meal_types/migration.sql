-- CreateEnum
CREATE TYPE "MealType" AS ENUM ('BREAKFAST', 'LUNCH', 'DINNER');

-- AlterTable
ALTER TABLE "Recipe" ADD COLUMN     "mealTypes" "MealType"[] DEFAULT ARRAY[]::"MealType"[];
