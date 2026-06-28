-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('AVATAR', 'SCORE_PROOF');

-- DropForeignKey
ALTER TABLE "ScoreProofs" DROP CONSTRAINT "ScoreProofs_frequent_score_id_fkey";

-- DropForeignKey
ALTER TABLE "ScoreProofs" DROP CONSTRAINT "ScoreProofs_student_grade_id_fkey";

-- DropForeignKey
ALTER TABLE "ScoreProofs" DROP CONSTRAINT "ScoreProofs_uploaded_by_teacher_id_fkey";

-- AlterTable
ALTER TABLE "Students" DROP COLUMN "image_url",
ADD COLUMN     "avatar_id" INTEGER;

-- AlterTable
ALTER TABLE "Teachers" DROP COLUMN "image_url",
ADD COLUMN     "avatar_id" INTEGER;

-- DropTable
DROP TABLE "ScoreProofs";

-- CreateTable
CREATE TABLE "Medias" (
    "id" SERIAL NOT NULL,
    "image_url" TEXT NOT NULL,
    "media_type" "MediaType" NOT NULL,
    "proof_type" "ProofType",
    "score_index" INTEGER,
    "uploaded_by_teacher_id" INTEGER,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "student_grade_id" INTEGER,
    "frequent_score_id" INTEGER,

    CONSTRAINT "Medias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Students_avatar_id_key" ON "Students"("avatar_id");

-- CreateIndex
CREATE UNIQUE INDEX "Teachers_avatar_id_key" ON "Teachers"("avatar_id");

-- AddForeignKey
ALTER TABLE "Students" ADD CONSTRAINT "Students_avatar_id_fkey" FOREIGN KEY ("avatar_id") REFERENCES "Medias"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teachers" ADD CONSTRAINT "Teachers_avatar_id_fkey" FOREIGN KEY ("avatar_id") REFERENCES "Medias"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medias" ADD CONSTRAINT "Medias_student_grade_id_fkey" FOREIGN KEY ("student_grade_id") REFERENCES "StudentGrades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medias" ADD CONSTRAINT "Medias_frequent_score_id_fkey" FOREIGN KEY ("frequent_score_id") REFERENCES "FrequentScores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medias" ADD CONSTRAINT "Medias_uploaded_by_teacher_id_fkey" FOREIGN KEY ("uploaded_by_teacher_id") REFERENCES "Teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
