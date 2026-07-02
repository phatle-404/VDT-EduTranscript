-- CreateTable
CREATE TABLE "TeacherSubjects" (
    "id" SERIAL NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "subject_id" INTEGER NOT NULL,
    "grade_levels" "GradeLevel"[] NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherSubjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchoolYearSubjects" (
    "id" SERIAL NOT NULL,
    "academic_year_id" INTEGER NOT NULL,
    "subject_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchoolYearSubjects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeacherSubjects_teacher_id_subject_id_key" ON "TeacherSubjects"("teacher_id", "subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "SchoolYearSubjects_academic_year_id_subject_id_key" ON "SchoolYearSubjects"("academic_year_id", "subject_id");

-- AddForeignKey
ALTER TABLE "TeacherSubjects" ADD CONSTRAINT "TeacherSubjects_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "Teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherSubjects" ADD CONSTRAINT "TeacherSubjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "Subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolYearSubjects" ADD CONSTRAINT "SchoolYearSubjects_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "AcademicYears"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolYearSubjects" ADD CONSTRAINT "SchoolYearSubjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "Subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
