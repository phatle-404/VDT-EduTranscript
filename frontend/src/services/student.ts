import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import {
  GetStudentsResponse,
  GetStudentsQuery,
  CreateStudentRequest,
  CreateStudentResponse,
  StudentDetail,
  UpdateStudentRequest,
} from "@/types";

export const studentService = {
  getStudents: async (
    query: GetStudentsQuery = {},
  ): Promise<GetStudentsResponse> => {
    // Filter out undefined and empty string query parameters
    const params = Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== ""),
    );
    const response = await axiosInstance.get<GetStudentsResponse>(
      API_ROUTES.TEACHER_BOOK.STUDENTS,
      { params },
    );
    return response.data;
  },

  addStudent: async (
    data: CreateStudentRequest,
  ): Promise<CreateStudentResponse> => {
    const response = await axiosInstance.post<CreateStudentResponse>(
      API_ROUTES.TEACHER_BOOK.STUDENTS,
      data,
    );
    return response.data;
  },

  getStudentDetail: async (classStudentId: number): Promise<StudentDetail> => {
    const response = await axiosInstance.get<StudentDetail>(
      `${API_ROUTES.TEACHER_BOOK.STUDENTS}/${classStudentId}`,
    );
    return response.data;
  },

  updateStudent: async (
    classStudentId: number,
    data: UpdateStudentRequest,
  ): Promise<StudentDetail> => {
    const response = await axiosInstance.patch<StudentDetail>(
      `${API_ROUTES.TEACHER_BOOK.STUDENTS}/${classStudentId}`,
      data,
    );
    return response.data;
  },
};
