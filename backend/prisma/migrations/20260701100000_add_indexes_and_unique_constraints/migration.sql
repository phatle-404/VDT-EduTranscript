-- Add indexes for Students
CREATE INDEX IF NOT EXISTS "Students_user_id_idx" ON "Students"("user_id");
CREATE INDEX IF NOT EXISTS "Students_deleted_at_idx" ON "Students"("deleted_at");

-- Add indexes for Teachers
CREATE INDEX IF NOT EXISTS "Teachers_deleted_at_idx" ON "Teachers"("deleted_at");

-- Add indexes for Semesters
CREATE INDEX IF NOT EXISTS "Semesters_academic_year_id_idx" ON "Semesters"("academic_year_id");

-- Add indexes for Classes
CREATE INDEX IF NOT EXISTS "Classes_academic_year_id_idx" ON "Classes"("academic_year_id");
CREATE INDEX IF NOT EXISTS "Classes_grade_level_idx" ON "Classes"("grade_level");

-- Add indexes for ClassStudents
CREATE INDEX IF NOT EXISTS "ClassStudents_class_id_idx" ON "ClassStudents"("class_id");
CREATE INDEX IF NOT EXISTS "ClassStudents_student_id_idx" ON "ClassStudents"("student_id");

-- Add indexes for HomeroomAssignments
CREATE INDEX IF NOT EXISTS "HomeroomAssignments_teacher_id_idx" ON "HomeroomAssignments"("teacher_id");
CREATE INDEX IF NOT EXISTS "HomeroomAssignments_class_id_idx" ON "HomeroomAssignments"("class_id");
CREATE INDEX IF NOT EXISTS "HomeroomAssignments_semester_id_idx" ON "HomeroomAssignments"("semester_id");

-- Add indexes and unique constraint for SubjectAssignments
CREATE INDEX IF NOT EXISTS "SubjectAssignments_teacher_id_idx" ON "SubjectAssignments"("teacher_id");
CREATE INDEX IF NOT EXISTS "SubjectAssignments_subject_id_idx" ON "SubjectAssignments"("subject_id");
CREATE INDEX IF NOT EXISTS "SubjectAssignments_class_id_idx" ON "SubjectAssignments"("class_id");
CREATE INDEX IF NOT EXISTS "SubjectAssignments_semester_id_idx" ON "SubjectAssignments"("semester_id");
CREATE UNIQUE INDEX IF NOT EXISTS "SubjectAssignments_class_id_subject_id_semester_id_key" ON "SubjectAssignments"("class_id", "subject_id", "semester_id");

-- Add indexes for SubjectGradebooks
CREATE INDEX IF NOT EXISTS "SubjectGradebooks_approved_by_teacher_id_idx" ON "SubjectGradebooks"("approved_by_teacher_id");
CREATE INDEX IF NOT EXISTS "SubjectGradebooks_status_idx" ON "SubjectGradebooks"("status");

-- Add indexes for StudentGrades
CREATE INDEX IF NOT EXISTS "StudentGrades_student_id_idx" ON "StudentGrades"("student_id");

-- Add indexes for Medias
CREATE INDEX IF NOT EXISTS "Medias_student_grade_id_idx" ON "Medias"("student_grade_id");
CREATE INDEX IF NOT EXISTS "Medias_frequent_score_id_idx" ON "Medias"("frequent_score_id");
CREATE INDEX IF NOT EXISTS "Medias_uploaded_by_teacher_id_idx" ON "Medias"("uploaded_by_teacher_id");

-- Add indexes for StudentTermSummaries
CREATE INDEX IF NOT EXISTS "StudentTermSummaries_class_id_idx" ON "StudentTermSummaries"("class_id");
CREATE INDEX IF NOT EXISTS "StudentTermSummaries_semester_id_idx" ON "StudentTermSummaries"("semester_id");

-- Add indexes and unique constraint for StudentYearSummaries
CREATE INDEX IF NOT EXISTS "StudentYearSummaries_class_id_idx" ON "StudentYearSummaries"("class_id");
CREATE INDEX IF NOT EXISTS "StudentYearSummaries_academic_year_id_idx" ON "StudentYearSummaries"("academic_year_id");
CREATE UNIQUE INDEX IF NOT EXISTS "StudentYearSummaries_student_id_class_id_academic_year_id_key" ON "StudentYearSummaries"("student_id", "class_id", "academic_year_id");

-- Add indexes for BlacklistTokens
CREATE INDEX IF NOT EXISTS "BlacklistTokens_expires_at_idx" ON "BlacklistTokens"("expires_at");

-- Add indexes for GradeDisputes
CREATE INDEX IF NOT EXISTS "GradeDisputes_status_idx" ON "GradeDisputes"("status");
