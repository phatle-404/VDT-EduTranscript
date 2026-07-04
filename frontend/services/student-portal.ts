import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import type {
  StudentProfile,
  StudentProfileUpdatePayload,
  TranscriptResponse,
} from "@/types/student-portal";

export const studentPortalService = {
  getProfile: async (): Promise<StudentProfile> => {
    const response = await axiosInstance.get<StudentProfile>(
      API_ROUTES.STUDENT_PORTAL.PROFILE,
    );
    return response.data;
  },

  updateProfile: async (
    data: StudentProfileUpdatePayload,
  ): Promise<{ message: string }> => {
    const response = await axiosInstance.patch<{ message: string }>(
      API_ROUTES.STUDENT_PORTAL.PROFILE,
      data,
    );
    return response.data;
  },

  getTranscripts: async (
    schoolYearId?: number,
  ): Promise<TranscriptResponse> => {
    const params = schoolYearId ? { schoolYearId } : {};
    const response = await axiosInstance.get<TranscriptResponse>(
      API_ROUTES.STUDENT_PORTAL.TRANSCRIPTS,
      { params },
    );
    return response.data;
  },
};
