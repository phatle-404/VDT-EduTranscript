import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import type {
  AdminClassListResponse,
  GetClassSubjectsResponse,
  SaveClassSubjectsRequest,
  ApplyGradeResponse,
} from "@/types/admin";

export const adminClassService = {
  getClasses: async (params?: {
    academic_year_id?: number;
    grade_level?: string;
    page_no?: number;
    page_size?: number;
    search?: string;
  }): Promise<AdminClassListResponse> => {
    const response = await axiosInstance.get<AdminClassListResponse>(
      API_ROUTES.ADMIN.CLASSES,
      { params },
    );
    return response.data;
  },

  getClassSubjects: async (
    classId: number,
  ): Promise<GetClassSubjectsResponse> => {
    const response = await axiosInstance.get<GetClassSubjectsResponse>(
      API_ROUTES.ADMIN.CLASS_SUBJECTS,
      { params: { class_id: classId } },
    );
    return response.data;
  },

  saveClassSubjects: async (
    classId: number,
    body: SaveClassSubjectsRequest,
  ): Promise<{ success: boolean; saved: number }> => {
    const response = await axiosInstance.put<{
      success: boolean;
      saved: number;
    }>(API_ROUTES.ADMIN.CLASS_SAVE_SUBJECTS(classId), body);
    return response.data;
  },

  applyToGrade: async (
    classId: number,
    academicYearId: number,
  ): Promise<ApplyGradeResponse> => {
    const response = await axiosInstance.post<ApplyGradeResponse>(
      API_ROUTES.ADMIN.CLASS_APPLY_GRADE(classId),
      { academic_year_id: academicYearId },
    );
    return response.data;
  },
};
