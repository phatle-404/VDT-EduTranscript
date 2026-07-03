import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import type {
  AdminSubject,
  AdminSubjectListResponse,
  AdminCreateSubjectRequest,
  AdminUpdateSubjectRequest,
} from "@/types/admin";

export const adminSubjectService = {
  getSubjects: async (params?: {
    page_no?: number;
    page_size?: number;
    search?: string;
    subject_type?: string;
    evaluation_type?: string;
  }): Promise<AdminSubjectListResponse> => {
    const response = await axiosInstance.get<AdminSubjectListResponse>(
      API_ROUTES.ADMIN.SUBJECTS,
      { params },
    );
    return response.data;
  },

  createSubject: async (
    data: AdminCreateSubjectRequest,
  ): Promise<AdminSubject> => {
    const response = await axiosInstance.post<AdminSubject>(
      API_ROUTES.ADMIN.SUBJECTS,
      data,
    );
    return response.data;
  },

  updateSubject: async (
    id: number,
    data: AdminUpdateSubjectRequest,
  ): Promise<void> => {
    await axiosInstance.put(API_ROUTES.ADMIN.SUBJECT(id), data);
  },

  deleteSubject: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.ADMIN.SUBJECT(id));
  },

  deleteSubjects: async (ids: number[]): Promise<void> => {
    await Promise.all(
      ids.map((id) => axiosInstance.delete(API_ROUTES.ADMIN.SUBJECT(id))),
    );
  },
};
