-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('Gym', 'Fitness Studio', 'General');

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "businessType" "BusinessType" NOT NULL DEFAULT 'General';
