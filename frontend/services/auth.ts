import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import { LoginRequest, LoginResponse } from "@/types/auth";

export const authService = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await axiosInstance.post<LoginResponse>(
      API_ROUTES.AUTH.LOGIN,
      data
    );
    return response.data;
  },

  logout: async (): Promise<{ message: string }> => {
    const response = await axiosInstance.post<{ message: string }>(
      API_ROUTES.AUTH.LOGOUT
    );
    return response.data;
  },

  getMe: async (): Promise<{ user: { sub: number; role: string } }> => {
    const response = await axiosInstance.post<{ user: { sub: number; role: string } }>(
      API_ROUTES.AUTH.ME
    );
    return response.data;
  },
};
