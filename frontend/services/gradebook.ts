import {
  SubjectAssignment,
  GradebookData,
  StudentGradeRow,
  GradebookFilters,
} from "@/types/gradebook";
import { Media } from "@/types/media";
import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";

const MIDTERM_WEIGHT = 2;
const FINAL_WEIGHT = 3;

function hasAllScores(
  scores: (number | null)[],
  midterm: number | null,
  final: number | null,
  frequentScoreCount: number,
): boolean {
  if (midterm === null || final === null) return false;
  if (scores.length < frequentScoreCount) return false;
  return scores.every((s) => s !== null);
}

function calculateAverage(
  scores: (number | null)[],
  midterm: number | null,
  final: number | null,
  frequentScoreCount: number,
): number | null {
  if (!hasAllScores(scores, midterm, final, frequentScoreCount)) return null;

  let total = 0;
  let count = 0;

  for (const s of scores as number[]) {
    total += s;
    count++;
  }
  total += midterm! * MIDTERM_WEIGHT;
  count += MIDTERM_WEIGHT;
  total += final! * FINAL_WEIGHT;
  count += FINAL_WEIGHT;

  return Math.round((total / count) * 10) / 10;
}

function isValidScore(
  value: number | null,
  evaluationType: "SCORE" | "REMARK",
): boolean {
  if (value === null) return false;
  if (evaluationType === "REMARK") return value === 0 || value === 1;
  return value >= 0 && value <= 10;
}

function validateGradebook(
  students: StudentGradeRow[],
  frequentScoreCount: number,
  evaluationType: "SCORE" | "REMARK",
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const student of students) {
    const hasAll =
      student.frequent_scores.length >= frequentScoreCount &&
      student.frequent_scores.every((s) => s !== null) &&
      student.score_midterm !== null &&
      student.score_final !== null;

    if (!hasAll) {
      errors.push(`${student.full_name}: chưa nhập đủ cột điểm`);
      continue;
    }

    for (let i = 0; i < frequentScoreCount; i++) {
      if (!isValidScore(student.frequent_scores[i], evaluationType)) {
        errors.push(
          `${student.full_name}: điểm thường xuyên cột ${i + 1} không hợp lệ`,
        );
        break;
      }
    }
    if (!isValidScore(student.score_midterm, evaluationType)) {
      errors.push(`${student.full_name}: điểm giữa kỳ không hợp lệ`);
    }
    if (!isValidScore(student.score_final, evaluationType)) {
      errors.push(`${student.full_name}: điểm cuối kỳ không hợp lệ`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export const gradebookService = {
  async getSubjectAssignments(
    filters: GradebookFilters,
  ): Promise<SubjectAssignment[]> {
    const params: {
      academic_year: string;
      class_id?: number;
      semester?: string;
      subject_id?: number;
    } = {
      academic_year: filters.academic_year,
    };

    if (filters.class_id !== null && filters.class_id !== undefined) {
      params.class_id = filters.class_id;
    }
    if (filters.subject_id !== null && filters.subject_id !== undefined) {
      params.subject_id = filters.subject_id;
    }
    if (filters.semester !== "") {
      params.semester = filters.semester;
    }

    const response = await axiosInstance.get<{
      assignments: SubjectAssignment[];
    }>(API_ROUTES.GRADEBOOK.SUBJECT_ASSIGNMENTS, { params });
    return response.data.assignments;
  },

  async getGradebookData(assignmentId: number): Promise<GradebookData | null> {
    const response = await axiosInstance.get<GradebookData>(
      API_ROUTES.GRADEBOOK.BY_ASSIGNMENT(assignmentId),
    );
    return response.data;
  },

  async saveGradebook(
    assignmentId: number,
    students: StudentGradeRow[],
  ): Promise<{ success: boolean }> {
    const payload = {
      students: students.map((s) => ({
        student_id: s.student_id,
        frequent_scores: s.frequent_scores,
        score_midterm: s.score_midterm,
        score_final: s.score_final,
        remark: s.remark,
      })),
    };
    const response = await axiosInstance.patch<{ success: boolean }>(
      API_ROUTES.GRADEBOOK.BY_ASSIGNMENT(assignmentId),
      payload,
    );
    return response.data;
  },

  async submitGradebook(assignmentId: number): Promise<{ success: boolean }> {
    const response = await axiosInstance.patch<{ success: boolean }>(
      API_ROUTES.GRADEBOOK.SUBMIT(assignmentId),
    );
    return response.data;
  },

  async previewImportExcel(
    file: File,
  ): Promise<{
    success: boolean;
    data: { sheets: { name: string; rowCount: number }[] };
  }> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await axiosInstance.post<{
      success: boolean;
      data: { sheets: { name: string; rowCount: number }[] };
    }>(API_ROUTES.GRADEBOOK.PREVIEW_IMPORT, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  async importGradebook(
    file: File,
    filters: GradebookFilters,
  ): Promise<{ success: boolean; message: string }> {
    const formData = new FormData();
    formData.append("file", file);

    const params: Record<string, string> = {
      academic_year: filters.academic_year,
      semester: filters.semester,
      subject_id: String(filters.subject_id ?? ""),
    };
    if (filters.class_id) {
      params.class_id = String(filters.class_id);
    }

    const response = await axiosInstance.post<{
      success: boolean;
      message: string;
    }>(API_ROUTES.GRADEBOOK.IMPORT, formData, {
      params,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  async exportGradebook(
    filters: GradebookFilters,
    scope: "class" | "all",
  ): Promise<{ blob: Blob; filename: string }> {
    const params: Record<string, string> = {
      academic_year: filters.academic_year,
      semester: filters.semester,
      subject_id: String(filters.subject_id ?? ""),
    };
    if (scope === "class" && filters.class_id) {
      params.class_id = String(filters.class_id);
    }
    const response = await axiosInstance.get(API_ROUTES.GRADEBOOK.EXPORT, {
      params,
      responseType: "blob",
    });
    
    const contentDisposition = response.headers["content-disposition"];
    let filename = "export.xlsx";
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }
    
    return { blob: response.data, filename };
  },

  async uploadScoreProofs(
    assignmentId: number,
    studentId: number,
    proofType: string,
    scoreIndex: number | undefined,
    files: File[],
  ): Promise<Media[]> {
    const formData = new FormData();
    formData.append("proof_type", proofType);
    if (scoreIndex !== undefined) {
      formData.append("score_index", String(scoreIndex));
    }
    for (const file of files) {
      formData.append("files", file);
    }
    const response = await axiosInstance.post<Media[]>(
      API_ROUTES.GRADEBOOK.PROOFS(assignmentId, studentId),
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  },

  async deleteScoreProof(
    assignmentId: number,
    studentId: number,
    mediaId: number,
  ): Promise<{ success: boolean; message: string }> {
    const response = await axiosInstance.delete<{
      success: boolean;
      message: string;
    }>(API_ROUTES.GRADEBOOK.DELETE_PROOF(assignmentId, studentId, mediaId));
    return response.data;
  },

  async respondToDispute(
    disputeId: number,
    reply: string
  ): Promise<{ success: boolean }> {
    const response = await axiosInstance.post<{ success: boolean }>(
      `/teacher-book/monitoring/dispute/${disputeId}/respond`,
      { reply }
    );
    return response.data;
  },

  calculateAverage,
  hasAllScores,
  validateGradebook,
};
