import { Role } from "@/enums/role";
import { Gender } from "@/enums/gender";
import { StudentStatus } from "@/enums/student-status";

export interface Address {
  id: number;
  province: string;
  district: string;
  ward?: string | null;
  street?: string | null;
}

export interface Student {
  id: number;
  user_id?: number | null;
  student_code: string;
  full_name: string;
  phone?: string | null;
  national_id?: string | null;
  gender: Gender;
  date_of_birth?: string | null;
  ethnicity?: string | null;
  status: StudentStatus;
  parent_name?: string | null;
  parent_phone?: string | null;
  image_url?: string | null;
  created_at: string;
  updated_at: string;
  address_id?: number | null;
  address?: Address | null;
}

export interface Teacher {
  id: number;
  user_id: number;
  teacher_code: string;
  full_name: string;
  phone?: string | null;
  national_id: string;
  gender: Gender;
  date_of_birth?: string | null;
  image_url?: string | null;
  created_at: string;
  updated_at: string;
  address_id?: number | null;
  address?: Address | null;
}

export interface BaseUserResponse {
  id: number;
  username: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminProfileResponse extends BaseUserResponse {
  role: Role.ADMIN;
  full_name?: string | null;
}

export interface TeacherProfileResponse extends BaseUserResponse {
  role: Role.TEACHER;
  teacher_code: string;
  full_name: string;
  phone?: string | null;
  national_id: string;
  gender: Gender;
  date_of_birth?: string | null;
  image_url?: string | null;
  address_id?: number | null;
  address?: Address | null;
}

export interface StudentProfileResponse extends BaseUserResponse {
  role: Role.STUDENT;
  student_code: string;
  full_name: string;
  phone?: string | null;
  national_id?: string | null;
  gender: Gender;
  date_of_birth?: string | null;
  ethnicity?: string | null;
  status: StudentStatus;
  parent_name?: string | null;
  parent_phone?: string | null;
  image_url?: string | null;
  address_id?: number | null;
  address?: Address | null;
}

export type UserProfileResponse = AdminProfileResponse | TeacherProfileResponse | StudentProfileResponse;