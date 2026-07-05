import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import type { GetYearSubjectsResponse } from "@/types/admin";

export const adminYearSubjectService = {
  getYearSubjects: async (
    academicYearId: number,
  ): Promise<GetYearSubjectsResponse> => {
    const response = await axiosInstance.get<GetYearSubjectsResponse>(
      API_ROUTES.ADMIN.YEAR_SUBJECTS,
      { params: { academic_year_id: academicYearId } },
    );
    return response.data;
  },

  activateYearSubject: async (
    academicYearId: number,
    subjectId: number,
  ): Promise<void> => {
    await axiosInstance.post(API_ROUTES.ADMIN.YEAR_SUBJECTS, {
      academic_year_id: academicYearId,
      subject_id: subjectId,
    });
  },

  deactivateYearSubject: async (yearSubjectId: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.ADMIN.YEAR_SUBJECT(yearSubjectId));
  },
};
