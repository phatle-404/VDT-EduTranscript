import {
  SubjectAssignment,
  GradebookData,
  StudentGradeRow,
  GradebookFilters,
} from "@/types/gradebook";
import { EvaluationType, GradebookStatus } from "@/enums/gradebook";

const MOCK_SUBJECT_ASSIGNMENTS: SubjectAssignment[] = [
  {
    id: 1,
    subject: { id: 1, name: "Toán học", evaluation_type: EvaluationType.SCORE, frequent_score_count: 4 },
    class: { id: 1, name: "10A1", grade_level: "GRADE_10" },
    semester: { id: 1, name: "SEMESTER_1" },
    academic_year: { id: 1, name: "2025-2026" },
  },
  {
    id: 2,
    subject: { id: 2, name: "Vật lý", evaluation_type: EvaluationType.SCORE, frequent_score_count: 3 },
    class: { id: 1, name: "10A1", grade_level: "GRADE_10" },
    semester: { id: 1, name: "SEMESTER_1" },
    academic_year: { id: 1, name: "2025-2026" },
  },
  {
    id: 3,
    subject: { id: 1, name: "Toán học", evaluation_type: EvaluationType.SCORE, frequent_score_count: 4 },
    class: { id: 1, name: "10A1", grade_level: "GRADE_10" },
    semester: { id: 2, name: "SEMESTER_2" },
    academic_year: { id: 1, name: "2025-2026" },
  },
  {
    id: 4,
    subject: { id: 2, name: "Vật lý", evaluation_type: EvaluationType.SCORE, frequent_score_count: 3 },
    class: { id: 1, name: "10A1", grade_level: "GRADE_10" },
    semester: { id: 2, name: "SEMESTER_2" },
    academic_year: { id: 1, name: "2025-2026" },
  },
];

const MOCK_STUDENTS_10A1_TOAN: StudentGradeRow[] = [
  { student_id: 1, student_code: "25100001", full_name: "Nguyễn Văn An", frequent_scores: [8.5, 7.0, 9.0, 8.0], score_midterm: 8.0, score_final: 8.5, average_score: 8.2, remark: "Học sinh tích cực, phát triển tốt" },
  { student_id: 2, student_code: "25100002", full_name: "Trần Thị Bình", frequent_scores: [9.0, 8.5, 9.5, 9.0], score_midterm: 9.0, score_final: 9.5, average_score: 9.1, remark: "" },
  { student_id: 3, student_code: "25100003", full_name: "Lê Hoàng Nam", frequent_scores: [6.0, 5.5, 7.0, 6.5], score_midterm: 6.5, score_final: 7.0, average_score: 6.5, remark: "Cần cố gắng hơn môn Toán" },
  { student_id: 4, student_code: "25100004", full_name: "Phạm Minh Tuấn", frequent_scores: [7.5, 8.0, 7.0, 7.5], score_midterm: 7.5, score_final: 8.0, average_score: 7.6, remark: "" },
  { student_id: 5, student_code: "25100005", full_name: "Hoàng Thị Mai", frequent_scores: [8.0, 7.5, 8.5, 8.0], score_midterm: 8.0, score_final: 8.5, average_score: 8.1, remark: "" },
  { student_id: 6, student_code: "25100006", full_name: "Đỗ Minh Châu", frequent_scores: [9.5, 9.0, 9.0, 9.5], score_midterm: 9.5, score_final: 9.0, average_score: 9.2, remark: "Xuất sắc, nên phát triển thêm" },
  { student_id: 7, student_code: "25100007", full_name: "Nguyễn Thanh Tùng", frequent_scores: [5.0, 6.0, 5.5, 5.0], score_midterm: 5.5, score_final: 6.0, average_score: 5.6, remark: "Yếu, cần phụ đạo thêm" },
  { student_id: 8, student_code: "25100008", full_name: "Vũ Thị Lan", frequent_scores: [7.0, 7.5, 8.0, 7.5], score_midterm: 7.5, score_final: 8.0, average_score: 7.6, remark: "" },
  { student_id: 9, student_code: "25100009", full_name: "Bùi Văn Hùng", frequent_scores: [6.5, 7.0, 6.0, 6.5], score_midterm: 6.5, score_final: 7.0, average_score: 6.6, remark: "" },
  { student_id: 10, student_code: "25100010", full_name: "Đặng Thị Ngọc", frequent_scores: [8.5, 9.0, 8.5, 9.0], score_midterm: 9.0, score_final: 9.0, average_score: 8.8, remark: "" },
];

const MOCK_STUDENTS_10A1_LY: StudentGradeRow[] = [
  { student_id: 1, student_code: "25100001", full_name: "Nguyễn Văn An", frequent_scores: [8.0, 7.5, 8.5], score_midterm: 8.0, score_final: 8.5, average_score: 8.1, remark: "" },
  { student_id: 2, student_code: "25100002", full_name: "Trần Thị Bình", frequent_scores: [9.0, 8.5, 9.0], score_midterm: 9.0, score_final: 9.0, average_score: 8.9, remark: "" },
  { student_id: 3, student_code: "25100003", full_name: "Lê Hoàng Nam", frequent_scores: [5.5, 6.0, 6.5], score_midterm: 6.0, score_final: 6.5, average_score: 6.1, remark: "Cần cố gắng hơn" },
  { student_id: 4, student_code: "25100004", full_name: "Phạm Minh Tuấn", frequent_scores: [7.0, 7.5, 8.0], score_midterm: 7.5, score_final: 8.0, average_score: 7.6, remark: "" },
  { student_id: 5, student_code: "25100005", full_name: "Hoàng Thị Mai", frequent_scores: [8.5, 8.0, 8.5], score_midterm: 8.5, score_final: 8.5, average_score: 8.4, remark: "" },
  { student_id: 6, student_code: "25100006", full_name: "Đỗ Minh Châu", frequent_scores: [9.0, 9.5, 9.0], score_midterm: 9.5, score_final: 9.0, average_score: 9.2, remark: "Xuất sắc" },
  { student_id: 7, student_code: "25100007", full_name: "Nguyễn Thanh Tùng", frequent_scores: [5.0, 5.5, 6.0], score_midterm: 5.5, score_final: 6.0, average_score: 5.6, remark: "Yếu, cần phụ đạo thêm" },
  { student_id: 8, student_code: "25100008", full_name: "Vũ Thị Lan", frequent_scores: [7.5, 7.0, 8.0], score_midterm: 7.5, score_final: 8.0, average_score: 7.6, remark: "" },
  { student_id: 9, student_code: "25100009", full_name: "Bùi Văn Hùng", frequent_scores: [6.0, 6.5, 7.0], score_midterm: 6.5, score_final: 7.0, average_score: 6.6, remark: "" },
  { student_id: 10, student_code: "25100010", full_name: "Đặng Thị Ngọc", frequent_scores: [8.0, 8.5, 9.0], score_midterm: 9.0, score_final: 9.0, average_score: 8.7, remark: "" },
];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function calculateAverage(scores: (number | null)[], midterm: number | null, final: number | null): number | null {
  const validScores = scores.filter((s): s is number => s !== null);
  if (validScores.length === 0 && midterm === null && final === null) return null;

  let total = 0;
  let count = 0;

  validScores.forEach((s) => { total += s; count++; });
  if (midterm !== null) { total += midterm * 2; count += 2; }
  if (final !== null) { total += final * 3; count += 3; }

  return count > 0 ? Math.round((total / count) * 10) / 10 : null;
}

export const gradebookService = {
  async getSubjectAssignments(filters: GradebookFilters): Promise<SubjectAssignment[]> {
    await delay(300);
    return MOCK_SUBJECT_ASSIGNMENTS.filter((a) => {
      if (filters.academic_year && a.academic_year.name !== filters.academic_year) return false;
      if (filters.class_id && a.class.id !== filters.class_id) return false;
      if (filters.semester && a.semester.name !== filters.semester) return false;
      return true;
    });
  },

  async getGradebookData(assignmentId: number): Promise<GradebookData | null> {
    await delay(400);
    const assignment = MOCK_SUBJECT_ASSIGNMENTS.find((a) => a.id === assignmentId);
    if (!assignment) return null;

    const sourceData = assignment.subject.name === "Toán học" ? MOCK_STUDENTS_10A1_TOAN : MOCK_STUDENTS_10A1_LY;
    const students = sourceData.map((s) => ({
      ...s,
      frequent_scores: s.frequent_scores.slice(0, assignment.subject.frequent_score_count),
    }));

    return {
      assignment_id: assignment.id,
      subject: assignment.subject,
      class_name: assignment.class.name,
      semester_name: assignment.semester.name === "SEMESTER_1" ? "Học kỳ I" : "Học kỳ II",
      academic_year_name: assignment.academic_year.name,
      status: GradebookStatus.DRAFT,
      students,
    };
  },

  async saveGradebook(assignmentId: number, students: StudentGradeRow[]): Promise<{ success: boolean }> {
    void assignmentId;
    void students;
    await delay(500);
    return { success: true };
  },

  calculateAverage,

  getUniqueYears(assignments: SubjectAssignment[]): string[] {
    const years = new Set(assignments.map((a) => a.academic_year.name));
    return Array.from(years);
  },

  getUniqueClasses(assignments: SubjectAssignment[], year?: string): { id: number; name: string }[] {
    const filtered = year ? assignments.filter((a) => a.academic_year.name === year) : assignments;
    const classMap = new Map<number, string>();
    filtered.forEach((a) => classMap.set(a.class.id, a.class.name));
    return Array.from(classMap.entries()).map(([id, name]) => ({ id, name }));
  },

  getUniqueSemesters(assignments: SubjectAssignment[], year?: string, classId?: number): string[] {
    let filtered = assignments;
    if (year) filtered = filtered.filter((a) => a.academic_year.name === year);
    if (classId) filtered = filtered.filter((a) => a.class.id === classId);
    const semesters = new Set(filtered.map((a) => a.semester.name));
    return Array.from(semesters);
  },
};
