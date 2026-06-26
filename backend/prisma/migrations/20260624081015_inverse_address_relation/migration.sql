/*
  Warnings:

  - You are about to drop the column `address_id` on the `Students` table. All the data in the column will be lost.
  - You are about to drop the column `address_id` on the `Teachers` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[student_id]` on the table `Addresses` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[teacher_id]` on the table `Addresses` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "Students" DROP CONSTRAINT "Students_address_id_fkey";

-- DropForeignKey
ALTER TABLE "Teachers" DROP CONSTRAINT "Teachers_address_id_fkey";

-- DropIndex
DROP INDEX "Students_address_id_key";

-- DropIndex
DROP INDEX "Teachers_address_id_key";

-- AlterTable
ALTER TABLE "Addresses" ADD COLUMN     "student_id" INTEGER,
ADD COLUMN     "teacher_id" INTEGER;

-- AlterTable
ALTER TABLE "Students" DROP COLUMN "address_id";

-- AlterTable
ALTER TABLE "Teachers" DROP COLUMN "address_id";

-- CreateIndex
CREATE UNIQUE INDEX "Addresses_student_id_key" ON "Addresses"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "Addresses_teacher_id_key" ON "Addresses"("teacher_id");

-- AddForeignKey
ALTER TABLE "Addresses" ADD CONSTRAINT "Addresses_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Addresses" ADD CONSTRAINT "Addresses_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "Teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
