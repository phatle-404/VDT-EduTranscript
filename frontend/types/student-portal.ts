import { AcademicRank } from "@/enums/academic-rank";

// ─── Profile ────────────────────────────────────────────────────────────────

export interface StudentProfileClass {
  id: number;
  class_code: string;
  name: string;
  grade_level: string;
}

export interface StudentProfileAcademicYear {
  id: number;
  name: string;
}

export interface StudentProfile {
  id: number;
  student_code: string;
  full_name: string;
  phone: string | null;
  national_id: string | null;
  gender: string;
  ethnicity: string | null;
  status: string;
  date_of_birth: string | null;
  parent_name: string | null;
  parent_phone: string | null;
  avatar: string | null;
  address: string | null;
  province_code: string | null;
  ward_code: string | null;
  province: string | null;
  ward: string | null;
  username: string | null;
  class: StudentProfileClass | null;
  academic_year: StudentProfileAcademicYear | null;
}

export interface StudentProfileUpdatePayload {
  phone?: string;
  parentName?: string;
  parentContact?: string;
  provinceCode?: string;
  wardCode?: string;
  street?: string;
}

// ─── Transcript ─────────────────────────────────────────────────────────────

export interface TranscriptSubject {
  subject_name: string;
  subject_code: string;
  evaluation_type: string;
  midterm1: number | null;
  final1: number | null;
  midterm2: number | null;
  final2: number | null;
  overallGrade: number | null;
  overallRemark: string | null;
}

export interface TranscriptYearSummary {
  gpa: number | null;
  conduct: AcademicRank | null;
  academicRanking: number | null;
}

export interface TranscriptResponse {
  academicYearId: number;
  academicYearName: string;
  className: string;
  gradeLevel: string;
  subjects: TranscriptSubject[];
  yearSummary: TranscriptYearSummary;
}


