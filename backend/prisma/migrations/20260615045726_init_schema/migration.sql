-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'TEACHER', 'STUDENT');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- CreateEnum
CREATE TYPE "StudentStatus" AS ENUM ('ACTIVE', 'TRANSFERRED_OUT', 'DROPPED', 'GRADUATED');

-- CreateEnum
CREATE TYPE "SemesterName" AS ENUM ('SEMESTER_1', 'SEMESTER_2');

-- CreateEnum
CREATE TYPE "EvaluationType" AS ENUM ('SCORE', 'REMARK');

-- CreateEnum
CREATE TYPE "SubjectType" AS ENUM ('CORE', 'SECONDARY');

-- CreateEnum
CREATE TYPE "GradeLevel" AS ENUM ('GRADE_10', 'GRADE_11', 'GRADE_12');

-- CreateEnum
CREATE TYPE "ClassStudentStatus" AS ENUM ('ACTIVE', 'TRANSFERRED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "GradebookStatus" AS ENUM ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RemarkResult" AS ENUM ('PASS', 'FAIL');

-- CreateEnum
CREATE TYPE "ProofType" AS ENUM ('FREQUENT', 'MIDTERM', 'FINAL');

-- CreateEnum
CREATE TYPE "FileType" AS ENUM ('IMAGE', 'PDF');

-- CreateEnum
CREATE TYPE "AcademicRank" AS ENUM ('EXCELLENT', 'GOOD', 'FAIR', 'PASS', 'FAIL');

-- CreateTable
CREATE TABLE "Users" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT,
    "role" "UserRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Students" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "student_code" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT,
    "national_id" TEXT,
    "gender" "Gender" NOT NULL,
    "ethnicity" TEXT,
    "status" "StudentStatus" NOT NULL,
    "parent_name" TEXT,
    "parent_phone" TEXT,
    "address" TEXT,
    "image_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Teachers" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "teacher_code" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT,
    "national_id" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "image_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Teachers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicYears" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "start_year" INTEGER NOT NULL,
    "end_year" INTEGER NOT NULL,

    CONSTRAINT "AcademicYears_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Semesters" (
    "id" SERIAL NOT NULL,
    "academic_year_id" INTEGER NOT NULL,
    "name" "SemesterName" NOT NULL,
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),

    CONSTRAINT "Semesters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subjects" (
    "id" SERIAL NOT NULL,
    "subject_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "evaluation_type" "EvaluationType" NOT NULL,
    "frequent_score_count" INTEGER NOT NULL DEFAULT 0,
    "subject_type" "SubjectType" NOT NULL DEFAULT 'SECONDARY',

    CONSTRAINT "Subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Classes" (
    "id" SERIAL NOT NULL,
    "class_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "grade_level" "GradeLevel" NOT NULL,
    "academic_year_id" INTEGER NOT NULL,

    CONSTRAINT "Classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassStudents" (
    "id" SERIAL NOT NULL,
    "class_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "status" "ClassStudentStatus" NOT NULL DEFAULT 'ACTIVE',
    "enrolled_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),

    CONSTRAINT "ClassStudents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HomeroomAssignments" (
    "id" SERIAL NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "class_id" INTEGER NOT NULL,
    "semester_id" INTEGER NOT NULL,
    "created_by_user_id" INTEGER NOT NULL,
    "effective_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),

    CONSTRAINT "HomeroomAssignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubjectAssignments" (
    "id" SERIAL NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "subject_id" INTEGER NOT NULL,
    "class_id" INTEGER NOT NULL,
    "semester_id" INTEGER NOT NULL,
    "created_by_user_id" INTEGER NOT NULL,

    CONSTRAINT "SubjectAssignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubjectGradebooks" (
    "id" SERIAL NOT NULL,
    "subject_assignment_id" INTEGER NOT NULL,
    "approved_by_teacher_id" INTEGER,
    "status" "GradebookStatus" NOT NULL DEFAULT 'DRAFT',
    "rejection_note" TEXT,
    "submitted_at" TIMESTAMP(3),
    "approved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubjectGradebooks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentGrades" (
    "id" SERIAL NOT NULL,
    "gradebook_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "score_midterm" DOUBLE PRECISION,
    "score_final" DOUBLE PRECISION,
    "remark_result" "RemarkResult",
    "average_score" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentGrades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FrequentScores" (
    "id" SERIAL NOT NULL,
    "student_grade_id" INTEGER NOT NULL,
    "score_index" INTEGER NOT NULL,
    "score_value" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FrequentScores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoreProofs" (
    "id" SERIAL NOT NULL,
    "student_grade_id" INTEGER,
    "frequent_score_id" INTEGER,
    "proof_type" "ProofType" NOT NULL,
    "file_url" TEXT NOT NULL,
    "file_type" "FileType" NOT NULL,
    "uploaded_by_teacher_id" INTEGER NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScoreProofs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentTermSummaries" (
    "id" SERIAL NOT NULL,
    "student_id" INTEGER NOT NULL,
    "class_id" INTEGER NOT NULL,
    "semester_id" INTEGER NOT NULL,
    "total_average" DOUBLE PRECISION,
    "academic_rank" "AcademicRank",
    "computed_at" TIMESTAMP(3),

    CONSTRAINT "StudentTermSummaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentYearSummaries" (
    "id" SERIAL NOT NULL,
    "student_id" INTEGER NOT NULL,
    "class_id" INTEGER NOT NULL,
    "academic_year_id" INTEGER NOT NULL,
    "year_average" DOUBLE PRECISION,
    "academic_rank" "AcademicRank",
    "is_promoted" BOOLEAN,
    "computed_at" TIMESTAMP(3),

    CONSTRAINT "StudentYearSummaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Users_username_key" ON "Users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Students_user_id_key" ON "Students"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "Students_student_code_key" ON "Students"("student_code");

-- CreateIndex
CREATE UNIQUE INDEX "Teachers_user_id_key" ON "Teachers"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "Teachers_teacher_code_key" ON "Teachers"("teacher_code");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicYears_name_key" ON "AcademicYears"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Subjects_subject_code_key" ON "Subjects"("subject_code");

-- CreateIndex
CREATE UNIQUE INDEX "Classes_class_code_key" ON "Classes"("class_code");

-- AddForeignKey
ALTER TABLE "Students" ADD CONSTRAINT "Students_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teachers" ADD CONSTRAINT "Teachers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Semesters" ADD CONSTRAINT "Semesters_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "AcademicYears"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Classes" ADD CONSTRAINT "Classes_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "AcademicYears"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassStudents" ADD CONSTRAINT "ClassStudents_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "Classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassStudents" ADD CONSTRAINT "ClassStudents_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeroomAssignments" ADD CONSTRAINT "HomeroomAssignments_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "Teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeroomAssignments" ADD CONSTRAINT "HomeroomAssignments_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "Classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeroomAssignments" ADD CONSTRAINT "HomeroomAssignments_semester_id_fkey" FOREIGN KEY ("semester_id") REFERENCES "Semesters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeroomAssignments" ADD CONSTRAINT "HomeroomAssignments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectAssignments" ADD CONSTRAINT "SubjectAssignments_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "Teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectAssignments" ADD CONSTRAINT "SubjectAssignments_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "Subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectAssignments" ADD CONSTRAINT "SubjectAssignments_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "Classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectAssignments" ADD CONSTRAINT "SubjectAssignments_semester_id_fkey" FOREIGN KEY ("semester_id") REFERENCES "Semesters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectAssignments" ADD CONSTRAINT "SubjectAssignments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectGradebooks" ADD CONSTRAINT "SubjectGradebooks_subject_assignment_id_fkey" FOREIGN KEY ("subject_assignment_id") REFERENCES "SubjectAssignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectGradebooks" ADD CONSTRAINT "SubjectGradebooks_approved_by_teacher_id_fkey" FOREIGN KEY ("approved_by_teacher_id") REFERENCES "Teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentGrades" ADD CONSTRAINT "StudentGrades_gradebook_id_fkey" FOREIGN KEY ("gradebook_id") REFERENCES "SubjectGradebooks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentGrades" ADD CONSTRAINT "StudentGrades_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FrequentScores" ADD CONSTRAINT "FrequentScores_student_grade_id_fkey" FOREIGN KEY ("student_grade_id") REFERENCES "StudentGrades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreProofs" ADD CONSTRAINT "ScoreProofs_student_grade_id_fkey" FOREIGN KEY ("student_grade_id") REFERENCES "StudentGrades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreProofs" ADD CONSTRAINT "ScoreProofs_frequent_score_id_fkey" FOREIGN KEY ("frequent_score_id") REFERENCES "FrequentScores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreProofs" ADD CONSTRAINT "ScoreProofs_uploaded_by_teacher_id_fkey" FOREIGN KEY ("uploaded_by_teacher_id") REFERENCES "Teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTermSummaries" ADD CONSTRAINT "StudentTermSummaries_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTermSummaries" ADD CONSTRAINT "StudentTermSummaries_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "Classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTermSummaries" ADD CONSTRAINT "StudentTermSummaries_semester_id_fkey" FOREIGN KEY ("semester_id") REFERENCES "Semesters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentYearSummaries" ADD CONSTRAINT "StudentYearSummaries_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentYearSummaries" ADD CONSTRAINT "StudentYearSummaries_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "Classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentYearSummaries" ADD CONSTRAINT "StudentYearSummaries_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "AcademicYears"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
