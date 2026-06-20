import { Gender } from "@/enums/gender";
import { ClassStudentStatus } from "@/enums/student-status";

export interface StudentInClass {
  class_student_id: number;
  student_id: number;
  student_code: string;
  full_name: string;
  gender: Gender;
  ethnicity: string | null;
  class_student_status: ClassStudentStatus;
  parent_name: string | null;
  parent_phone: string | null;
  image_url: string | null;
  enrolled_date: string;
  end_date: string | null;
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
  search?: string;
  gender?: string;
  class_student_status?: ClassStudentStatus;
  sort_by?: "student_code" | "full_name";
  sort_dir?: "asc" | "desc";
}
