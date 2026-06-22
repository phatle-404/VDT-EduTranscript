-- AlterTable
ALTER TABLE "Students" ADD COLUMN     "date_of_birth" TIMESTAMP(3),
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "national_id_hash" TEXT,
ADD COLUMN     "parent_phone_hash" TEXT,
ADD COLUMN     "phone_hash" TEXT;

-- AlterTable
ALTER TABLE "Teachers" ADD COLUMN     "date_of_birth" TIMESTAMP(3),
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "national_id_hash" TEXT,
ADD COLUMN     "phone_hash" TEXT;

-- AlterTable
ALTER TABLE "Users" ADD COLUMN     "deleted_at" TIMESTAMP(3);
