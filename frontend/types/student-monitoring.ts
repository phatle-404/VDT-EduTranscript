import { EvaluationType } from "@/enums/evaluation-type";
import { Gender } from "@/enums/gender";
import { Semester } from "@/enums/semester";

export type TermFilter = "SEMESTER_1" | "SEMESTER_2" | "YEARLY";

export interface MonitoringGridParams {
  page_no?: number;
  page_size?: number;
  search?: string;
  tab?: string;
  term?: TermFilter;
  sort_by?: string;
  sort_dir?: string;
}

export interface ScoreDetail {
  average_score: number | string | null;
}

export interface SubjectGrades {
  subject_code: string;
  subject_name: string;
  evaluation_type: EvaluationType;
  semester_1: ScoreDetail;
  semester_2: ScoreDetail;
  yearly: ScoreDetail;
}

export interface StudentMonitoringRow {
  student_id: number;
  student_code: string;
  full_name: string;
  gender: Gender;
  is_verified_semester_1: boolean;
  is_verified_semester_2: boolean;
  subjects: SubjectGrades[];
  semester_1_gpa?: number | null;
  semester_1_rank?: string | null;
  semester_2_gpa?: number | null;
  semester_2_rank?: string | null;
  yearly_gpa?: number | null;
  yearly_rank?: string | null;
}

export interface TabCounts {
  all: number;
  excellent: number;
  good: number;
  fair: number;
  pass: number;
  fail: number;
  incomplete: number;
}

export interface StudentMonitoringResponse {
  class_id: number;
  class_name: string;
  page_no: number;
  page_size: number;
  total: number;
  total_pages: number;
  tab_counts: TabCounts;
  students: StudentMonitoringRow[];
}

export interface MonitoringSubject {
  subject_code: string;
  subject_name: string;
}

// Added strictly typed detail response interfaces to fix `any` types in DetailGradeModal.tsx
export interface TermScoreDetail {
  frequent: (number | string | null)[];
  midterm: number | string | null;
  final: number | string | null;
  average_score: number | string | null;
  updated_at: string;
  is_disputed: boolean;
  dispute_status?: string | null;
  dispute_reason?: string | null;
  dispute_reply?: string | null;
  student_grade_id?: number;
  gradebook_status?: string | null;
}

export interface DetailSubjectGrade {
  subject_code: string;
  subject_name: string;
  evaluation_type: EvaluationType;
  semester_1: TermScoreDetail;
  semester_2: TermScoreDetail;
  yearly: { average_score: number | string | null };
}

export interface StudentTermDetailResponse {
  student_id: number;
  student_code: string;
  full_name: string;
  term: Semester;
  is_verified: boolean;
  subjects: DetailSubjectGrade[];
}
