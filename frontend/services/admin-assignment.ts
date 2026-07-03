import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import type {
  TeacherPicker,
  AdminCreateAssignmentRequest,
} from "@/types/admin";

export const adminAssignmentService = {
  getTeachersBySubject: async (
    subjectId: number,
    gradeLevel?: string,
  ): Promise<TeacherPicker[]> => {
    const response = await axiosInstance.get<{ data: TeacherPicker[] }>(
      API_ROUTES.ADMIN.TEACHERS_BY_SUBJECT,
      { params: { subject_id: subjectId, grade_level: gradeLevel } },
    );
    return response.data.data;
  },

  createAssignment: async (
    data: AdminCreateAssignmentRequest,
  ): Promise<void> => {
    await axiosInstance.post(API_ROUTES.ADMIN.SUBJECT_ASSIGNMENTS, data);
  },

  updateAssignment: async (
    id: number,
    data: { teacher_id: number },
  ): Promise<void> => {
    await axiosInstance.put(API_ROUTES.ADMIN.SUBJECT_ASSIGNMENT(id), data);
  },

  deleteAssignment: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.ADMIN.SUBJECT_ASSIGNMENT(id));
  },
};
