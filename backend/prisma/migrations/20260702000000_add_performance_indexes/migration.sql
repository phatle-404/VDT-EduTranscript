-- Add performance indexes
CREATE INDEX IF NOT EXISTS "StudentGrades_gradebook_id_idx" ON "StudentGrades"("gradebook_id");
CREATE INDEX IF NOT EXISTS "FrequentScores_student_grade_id_idx" ON "FrequentScores"("student_grade_id");
CREATE INDEX IF NOT EXISTS "Addresses_province_code_idx" ON "Addresses"("province_code");
CREATE INDEX IF NOT EXISTS "Users_role_is_active_idx" ON "Users"("role", "is_active");
CREATE INDEX IF NOT EXISTS "ClassStudents_class_id_status_idx" ON "ClassStudents"("class_id", "status");
