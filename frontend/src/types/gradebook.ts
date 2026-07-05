import { EvaluationType, GradebookStatus, Semester } from "@/enums/gradebook";

export interface SubjectInfo {
  id: number;
  name: string;
  evaluation_type: EvaluationType;
  frequent_score_count: number;
}

export interface ClassInfo {
  id: number;
  name: string;
  grade_level: string;
}

export interface SemesterInfo {
  id: number;
  name: Semester;
}

export interface AcademicYearInfo {
  id: number;
  name: string;
}

export interface SubjectAssignment {
  id: number;
  subject: SubjectInfo;
  class: ClassInfo;
  semester: SemesterInfo;
  academic_year: AcademicYearInfo;
}

import { Media } from "./media";

export interface StudentGradeRow {
  student_id: number;
  student_code: string;
  full_name: string;
  frequent_scores: (number | null)[];
  score_midterm: number | null;
  score_final: number | null;
  average_score: number | null;
  remark: string | null;
  score_proofs: Media[];
  is_disputed?: boolean;
  dispute_status?: string | null;
  dispute_reason?: string | null;
  dispute_reply?: string | null;
  student_grade_id?: number;
  dispute_id?: number | null;
}

export interface GradebookData {
  assignment_id: number;
  subject: SubjectInfo;
  class_name: string;
  semester_name: string;
  academic_year_name: string;
  status: GradebookStatus;
  rejection_note?: string | null;
  can_submit?: boolean;
  days_remaining?: number | null;
  submission_deadline?: string | null;
  students: StudentGradeRow[];
}

export interface GradebookFilters {
  academic_year: string;
  class_id: number | null;
  semester: string;
  subject_id: number | null;
}
