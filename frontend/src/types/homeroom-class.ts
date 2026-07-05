import { Semester } from "@/enums/semester";

export interface HomeroomClass {
  homeroom_assignment_id: number;
  teacher_id: number;
  class_id: number;
  class_code: string;
  class_name: string;
  grade_level: string;
  semester_id: number;
  semester_name: Semester;
  academic_year_id: number;
  academic_year_name: string;
  effective_date: string;
  end_date: string | null;
}
