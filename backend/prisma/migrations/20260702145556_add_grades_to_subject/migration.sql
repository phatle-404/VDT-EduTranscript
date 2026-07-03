-- AlterTable
ALTER TABLE "Subjects" ADD COLUMN "grade_levels" "GradeLevel"[] NOT NULL DEFAULT '{GRADE_10,GRADE_11,GRADE_12}';
