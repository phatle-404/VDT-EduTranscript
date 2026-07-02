import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import { Semester } from "@/enums/semester";
import {
  StudentMonitoringRow,
  StudentMonitoringResponse,
  MonitoringSubject,
  StudentTermDetailResponse,
} from "@/types/student-monitoring";

export type {
  StudentMonitoringRow,
  StudentMonitoringResponse,
  MonitoringSubject,
  StudentTermDetailResponse,
};

export const studentMonitoringService = {
  async getMonitoringGrid(params: {
    page_no: number;
    page_size: number;
    search?: string;
    tab?: string;
    term?: "SEMESTER_1" | "SEMESTER_2" | "YEARLY";
    sort_by?: string;
    sort_dir?: string;
  }): Promise<StudentMonitoringResponse> {
    const response = await axiosInstance.get<StudentMonitoringResponse>(
      API_ROUTES.TEACHER_BOOK.MONITORING,
      { params },
    );
    return response.data;
  },

  async getStudentTermDetail(
    studentId: number | string,
    term: Semester,
  ): Promise<StudentTermDetailResponse> {
    const response = await axiosInstance.get<StudentTermDetailResponse>(
      API_ROUTES.TEACHER_BOOK.MONITORING_DETAIL(studentId, term),
    );
    return response.data;
  },

  async createDispute(body: {
    student_grade_id: number;
    dispute_reason: string;
  }): Promise<{ success: boolean; message: string }> {
    const response = await axiosInstance.post<{
      success: boolean;
      message: string;
    }>(API_ROUTES.TEACHER_BOOK.MONITORING_DISPUTE, body);
    return response.data;
  },

  async verifyTerm(body: {
    student_id: number;
    term: Semester;
  }): Promise<{ success: boolean; message: string }> {
    const response = await axiosInstance.post<{
      success: boolean;
      message: string;
    }>(API_ROUTES.TEACHER_BOOK.MONITORING_VERIFY, body);
    return response.data;
  },

  async getMonitoringSubjects(classId: number): Promise<MonitoringSubject[]> {
    const response = await axiosInstance.get<MonitoringSubject[]>(
      API_ROUTES.TEACHER_BOOK.MONITORING_SUBJECTS(classId),
    );
    return response.data;
  },

  async exportMonitoringExcel(
    term?: "SEMESTER_1" | "SEMESTER_2" | "ALL",
    includeSubjects?: boolean,
  ): Promise<{ blob: Blob; filename: string }> {
    const params = new URLSearchParams();
    if (term) params.append("term", term);
    if (includeSubjects !== undefined) {
      params.append("include_subjects", String(includeSubjects));
    }
    const response = await axiosInstance.get(
      `${API_ROUTES.TEACHER_BOOK.MONITORING_EXCEL}?${params.toString()}`,
      { responseType: "blob" },
    );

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
};
