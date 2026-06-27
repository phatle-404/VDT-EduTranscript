-- CreateIndex
CREATE UNIQUE INDEX "SubjectGradebooks_subject_assignment_id_key" ON "SubjectGradebooks"("subject_assignment_id");

-- CreateIndex
CREATE UNIQUE INDEX "StudentGrades_gradebook_id_student_id_key" ON "StudentGrades"("gradebook_id", "student_id");
