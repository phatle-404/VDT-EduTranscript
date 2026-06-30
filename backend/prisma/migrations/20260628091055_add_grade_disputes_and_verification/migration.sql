-- CreateEnum
CREATE TYPE "DisputeStatus" AS ENUM ('PENDING', 'RESOLVED', 'REJECTED');

-- AlterTable
ALTER TABLE "StudentTermSummaries" ADD COLUMN     "is_verified" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "GradeDisputes" (
    "id" SERIAL NOT NULL,
    "student_grade_id" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "DisputeStatus" NOT NULL DEFAULT 'PENDING',
    "reply" TEXT,
    "proof_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GradeDisputes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GradeDisputes_student_grade_id_key" ON "GradeDisputes"("student_grade_id");

-- AddForeignKey
ALTER TABLE "GradeDisputes" ADD CONSTRAINT "GradeDisputes_student_grade_id_fkey" FOREIGN KEY ("student_grade_id") REFERENCES "StudentGrades"("id") ON DELETE CASCADE ON UPDATE CASCADE;
