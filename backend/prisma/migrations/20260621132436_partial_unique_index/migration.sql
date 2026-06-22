-- Add partial unique index for Student.national_id_hash
CREATE UNIQUE INDEX "Student_national_id_hash_unique" ON "Students"("national_id_hash") WHERE "deleted_at" IS NULL;

-- Add partial unique index for Teacher.national_id_hash
CREATE UNIQUE INDEX "Teacher_national_id_hash_unique" ON "Teachers"("national_id_hash") WHERE "deleted_at" IS NULL;