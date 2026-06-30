-- AlterTable
ALTER TABLE "GradeDisputes" ADD COLUMN "replied_at" TIMESTAMP(3);
ALTER TABLE "GradeDisputes" DROP COLUMN "proof_url";
