import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import type {
  AdminUserListResponse,
  AdminCreateUserRequest,
  AdminUpdateUserRequest,
} from "@/types/admin";

export const adminUserService = {
  getUsers: async (params: {
    page_no?: number;
    page_size?: number;
    search?: string;
    role?: string;
    sort_by?: string;
    sort_order?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<AdminUserListResponse> => {
    const response = await axiosInstance.get<AdminUserListResponse>(
      API_ROUTES.ADMIN.USERS,
      { params },
    );
    return response.data;
  },

  createUser: async (data: AdminCreateUserRequest): Promise<void> => {
    await axiosInstance.post(API_ROUTES.ADMIN.USERS, data);
  },

  updateUser: async (
    id: number,
    data: AdminUpdateUserRequest,
  ): Promise<void> => {
    await axiosInstance.put(API_ROUTES.ADMIN.USER(id), data);
  },

  deleteUser: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.ADMIN.USER(id));
  },
};
