import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import { GetStudentsResponse, GetStudentsQuery, CreateStudentRequest, CreateStudentResponse } from "@/types";

export const studentService = {
  getStudents: async (query: GetStudentsQuery = {}): Promise<GetStudentsResponse> => {
    // Filter out undefined and empty string query parameters
    const params = Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== "")
    );
    const response = await axiosInstance.get<GetStudentsResponse>(
      API_ROUTES.TEACHER_BOOK.STUDENTS,
      { params }
    );
    return response.data;
  },
  addStudent: async (data: CreateStudentRequest): Promise<CreateStudentResponse> => {
    const response = await axiosInstance.post<CreateStudentResponse>(
      API_ROUTES.TEACHER_BOOK.STUDENTS,
      data
    );
    return response.data;
  },
};

