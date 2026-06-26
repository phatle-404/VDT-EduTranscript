-- AlterTable: Add remark column to StudentGrades
ALTER TABLE "StudentGrades" ADD COLUMN "remark" TEXT;

-- Step 1: Create new enum type without SEMESTER_3
CREATE TYPE "SemesterName_new" AS ENUM ('SEMESTER_1', 'SEMESTER_2');

-- Step 2: Update existing SEMESTER_3 records to SEMESTER_2 (fallback safe value)
UPDATE "Semesters" SET "name" = 'SEMESTER_2' WHERE "name" = 'SEMESTER_3';

-- Step 3: Alter column to use new enum type
ALTER TABLE "Semesters" ALTER COLUMN "name" TYPE "SemesterName_new" USING "name"::text::"SemesterName_new";

-- Step 4: Drop old enum type
DROP TYPE "SemesterName";

-- Step 5: Rename new enum type to original name
ALTER TYPE "SemesterName_new" RENAME TO "SemesterName";
