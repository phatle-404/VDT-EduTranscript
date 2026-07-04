import { Role } from "@/enums/role";
import { EvaluationType } from "@/enums/evaluation-type";

export type SubjectType = "CORE" | "SECONDARY";

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export interface PaginationMeta {
  page_no: number;
  page_size: number;
  total_pages: number;
  total_items: number;
}

// ---------------------------------------------------------------------------
// User types
// ---------------------------------------------------------------------------

export interface AdminUserDetailInfoStudent {
  student_code: string;
  class_name: string;
  grade_level: string;
}

export interface AdminUserDetailInfoTeacher {
  teacher_code: string;
  subject_name: string;
  grade_levels: string[];
}

export interface AdminUser {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  gender?: string;
  detail_info?: AdminUserDetailInfoStudent | AdminUserDetailInfoTeacher | null;
}

export interface AdminUserSummary {
  total_all: number;
  total_admin: number;
  total_teacher: number;
  total_student: number;
}

export interface AdminUserListResponse {
  data: AdminUser[];
  pagination: PaginationMeta;
  summary: AdminUserSummary;
}

export interface AdminCreateUserRequest {
  username: string;
  full_name: string;
  password: string;
  role: Role;
  phone?: string;
  gender?: string;

  // Student
  student_code?: string;
  class_id?: number;

  // Teacher
  teacher_code?: string;
  subject_id?: number;
  grade_levels?: string[];
}

export interface AdminUpdateUserRequest {
  full_name?: string;
  password?: string;
  is_active?: boolean;
  gender?: string;
  subject_id?: number;
  grade_levels?: string[];
  class_id?: number;
}

// ---------------------------------------------------------------------------
// Teacher picker (for class-subject assignment)
// ---------------------------------------------------------------------------

export interface TeacherPicker {
  teacher_id: number;
  teacher_code: string;
  full_name: string;
}

// ---------------------------------------------------------------------------
// Subject
// ---------------------------------------------------------------------------

export interface AdminSubject {
  id: number;
  subject_code: string;
  name: string;
  subject_type: SubjectType;
  evaluation_type: EvaluationType;
  frequent_score_count: number;
  grade_levels: string[];
}

export interface AdminSubjectSummary {
  total_all: number;
  total_score: number;
  total_remark: number;
  total_core: number;
  total_secondary: number;
}

export interface AdminSubjectListResponse {
  data: AdminSubject[];
  pagination: PaginationMeta;
  summary: AdminSubjectSummary;
}

export interface AdminCreateSubjectRequest {
  subject_code: string;
  name: string;
  subject_type: SubjectType;
  evaluation_type: EvaluationType;
  frequent_score_count: number;
  grade_levels?: string[];
}

export interface AdminUpdateSubjectRequest {
  name?: string;
  subject_type?: SubjectType;
  frequent_score_count?: number;
  grade_levels?: string[];
}

// ---------------------------------------------------------------------------
// Class
// ---------------------------------------------------------------------------

export interface AdminClass {
  id: number;
  class_code: string;
  name: string;
  grade_level: string;
  academic_year_id: number;
  academic_year_name: string;
  student_count: number;
}

export interface AdminClassSummary {
  total_all: number;
  total_grade_10: number;
  total_grade_11: number;
  total_grade_12: number;
}

export interface AdminClassListResponse {
  data: AdminClass[];
  pagination: PaginationMeta;
  summary: AdminClassSummary;
}

// ---------------------------------------------------------------------------
// Academic Year
// ---------------------------------------------------------------------------

export interface AdminAcademicYear {
  id: number;
  name: string;
  start_year: number;
  end_year: number;
}

// ---------------------------------------------------------------------------
// Assignment
// ---------------------------------------------------------------------------

export interface AdminCreateAssignmentRequest {
  teacher_id: number;
  subject_id: number;
  class_id: number;
  semester_id: number;
}

export interface AdminUpdateAssignmentRequest {
  teacher_id: number;
}

// ---------------------------------------------------------------------------
// Class-Subject config
// ---------------------------------------------------------------------------

export interface ClassSubjectSemesterSlot {
  semester_id: number;
  assignment_id?: number;
  teacher_id?: number;
  teacher_name?: string;
  teacher_code?: string;
  status: "ASSIGNED" | "UNASSIGNED";
}

export interface ClassSubjectRow {
  subject_id: number;
  subject_code: string;
  subject_name: string;
  subject_type: SubjectType;
  evaluation_type: EvaluationType;
  grade_levels: string[];
  is_active: boolean;
  semester1?: ClassSubjectSemesterSlot | null;
  semester2?: ClassSubjectSemesterSlot | null;
}

export interface ClassInfo {
  id: number;
  name: string;
  grade_level: string;
  academic_year_id: number;
  academic_year_name: string;
}

export interface GetClassSubjectsResponse {
  class: ClassInfo;
  subjects: ClassSubjectRow[];
}

export interface SaveClassSubjectsRequest {
  academic_year_id: number;
  subjects: {
    subject_id: number;
    is_active: boolean;
    semester1_teacher_id: number | null;
    semester2_teacher_id: number | null;
  }[];
}

export interface ApplyGradeResponse {
  applied: number;
  skipped: number;
  errors: string[];
}

// ---------------------------------------------------------------------------
// Year Subjects
// ---------------------------------------------------------------------------

export interface YearSubjectItem {
  subject_id: number;
  subject_code: string;
  name: string;
  evaluation_type: EvaluationType;
  subject_type: SubjectType;
  frequent_score_count: number;
  grade_levels: string[];
  is_active: boolean;
  school_year_subject_id?: number;
  can_deactivate: boolean;
  deactivate_block_reason?: string;
}

export interface GetYearSubjectsResponse {
  academic_year: { id: number; name: string };
  subjects: YearSubjectItem[];
}
