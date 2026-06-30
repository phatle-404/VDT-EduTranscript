-- CreateIndex
CREATE UNIQUE INDEX "StudentTermSummaries_student_id_class_id_semester_id_key" ON "StudentTermSummaries"("student_id", "class_id", "semester_id");
