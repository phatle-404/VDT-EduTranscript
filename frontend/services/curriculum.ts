import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import type { AdminAcademicYear } from "@/types/admin";

export const curriculumService = {
  getAcademicYears: async (): Promise<AdminAcademicYear[]> => {
    const response = await axiosInstance.get<AdminAcademicYear[]>(
      API_ROUTES.CURRICULUM.ACADEMIC_YEARS,
    );
    return response.data;
  },

  getSemesters: async (
    academicYearId: number,
  ): Promise<{ id: number; name: string }[]> => {
    const response = await axiosInstance.get<{ id: number; name: string }[]>(
      API_ROUTES.CURRICULUM.SEMESTERS,
      { params: { academic_year_id: academicYearId } },
    );
    return response.data;
  },
};
