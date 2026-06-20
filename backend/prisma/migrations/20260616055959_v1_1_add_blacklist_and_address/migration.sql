/*
  Warnings:

  - You are about to drop the column `address` on the `Students` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[address_id]` on the table `Students` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[address_id]` on the table `Teachers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "AddressType" AS ENUM ('PERMANENT', 'TEMPORARY');

-- AlterTable
ALTER TABLE "Students" DROP COLUMN "address",
ADD COLUMN     "address_id" INTEGER;

-- AlterTable
ALTER TABLE "Teachers" ADD COLUMN     "address_id" INTEGER;

-- CreateTable
CREATE TABLE "Addresses" (
    "id" SERIAL NOT NULL,
    "province" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "ward" TEXT,
    "street" TEXT,
    "address_type" "AddressType" NOT NULL DEFAULT 'PERMANENT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlacklistTokens" (
    "id" SERIAL NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlacklistTokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BlacklistTokens_token_key" ON "BlacklistTokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Students_address_id_key" ON "Students"("address_id");

-- CreateIndex
CREATE UNIQUE INDEX "Teachers_address_id_key" ON "Teachers"("address_id");

-- AddForeignKey
ALTER TABLE "Students" ADD CONSTRAINT "Students_address_id_fkey" FOREIGN KEY ("address_id") REFERENCES "Addresses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teachers" ADD CONSTRAINT "Teachers_address_id_fkey" FOREIGN KEY ("address_id") REFERENCES "Addresses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
