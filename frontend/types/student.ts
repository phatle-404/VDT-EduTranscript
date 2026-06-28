import { Gender } from "@/enums/gender";
import { ClassStudentStatus } from "@/enums/class-student-statuses";
import { Ethnicity } from "@/enums/ethnicity";
import { Media } from "./media";

export interface StudentInClass {
  class_student_id: number;
  student_id: number;
  student_code: string;
  full_name: string;
  gender: Gender;
  ethnicity: Ethnicity | null;
  date_of_birth: string | null;
  class_student_status: ClassStudentStatus;
  parent_name: string | null;
  parent_phone: string | null;
  avatar: Media | null;
  enrolled_date: string;
  end_date: string | null;
}

export interface CreateStudentRequest {
  full_name: string;
  gender: Gender;
  date_of_birth?: string;
  ethnicity?: Ethnicity;
  phone?: string;
  national_id?: string;
  parent_name?: string;
  parent_phone?: string;
  province_code?: string;
  ward_code?: string;
  street?: string;
}

export interface CreateStudentResponse {
  message: string;
  data: {
    student_id: number;
    student_code: string;
    username: string;
    password_hint: string;
  };
}

export interface GetStudentsResponse {
  class_id: number;
  class_name: string;
  page_no: number;
  page_size: number;
  total: number;
  total_pages: number;
  count_active: number;
  count_transferred: number;
  count_withdrawn: number;
  students: StudentInClass[];
}

export interface GetStudentsQuery {
  page_no?: number;
  page_size?: number;
  student_code?: string;
  full_name?: string;
  ethnicity?: Ethnicity;
  gender?: Gender;
  class_student_status?: ClassStudentStatus;
  sort_by?: "student_code" | "full_name";
  sort_dir?: "asc" | "desc";
}

export interface StudentDetail extends StudentInClass {
  phone: string | null;
  national_id: string | null;
  province_code?: string | null;
  ward_code?: string | null;
  province?: string | null;
  ward?: string | null;
  street?: string | null;
}

export interface UpdateStudentRequest {
  full_name?: string;
  gender?: Gender;
  date_of_birth?: string | null;
  ethnicity?: Ethnicity | null;
  phone?: string | null;
  national_id?: string | null;
  parent_name?: string | null;
  parent_phone?: string | null;
  province_code?: string | null;
  ward_code?: string | null;
  street?: string | null;
}

