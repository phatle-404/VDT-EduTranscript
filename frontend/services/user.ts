import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import { UserProfileResponse } from "@/types/user";

export const userService = {
  getCurrentUser: async (): Promise<UserProfileResponse> => {
    const response = await axiosInstance.get<UserProfileResponse>(
      API_ROUTES.USERS.ME
    );
    return response.data;
  },
};
