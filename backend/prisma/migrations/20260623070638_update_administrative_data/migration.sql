/*
  Warnings:

  - You are about to drop the column `district` on the `Addresses` table. All the data in the column will be lost.
  - You are about to drop the column `province` on the `Addresses` table. All the data in the column will be lost.
  - You are about to drop the column `ward` on the `Addresses` table. All the data in the column will be lost.
  - Added the required column `province_code` to the `Addresses` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Addresses" DROP COLUMN "district",
DROP COLUMN "province",
DROP COLUMN "ward",
ADD COLUMN     "province_code" VARCHAR(20) NOT NULL,
ADD COLUMN     "ward_code" VARCHAR(20);

-- CreateTable
CREATE TABLE "provinces" (
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "name_en" VARCHAR(255),
    "full_name" VARCHAR(255) NOT NULL,
    "full_name_en" VARCHAR(255),
    "code_name" VARCHAR(255),

    CONSTRAINT "provinces_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "wards" (
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "name_en" VARCHAR(255),
    "full_name" VARCHAR(255),
    "full_name_en" VARCHAR(255),
    "code_name" VARCHAR(255),
    "province_code" VARCHAR(20),

    CONSTRAINT "wards_pkey" PRIMARY KEY ("code")
);

-- AddForeignKey
ALTER TABLE "Addresses" ADD CONSTRAINT "Addresses_province_code_fkey" FOREIGN KEY ("province_code") REFERENCES "provinces"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Addresses" ADD CONSTRAINT "Addresses_ward_code_fkey" FOREIGN KEY ("ward_code") REFERENCES "wards"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wards" ADD CONSTRAINT "wards_province_code_fkey" FOREIGN KEY ("province_code") REFERENCES "provinces"("code") ON DELETE SET NULL ON UPDATE CASCADE;
