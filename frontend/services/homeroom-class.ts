import { HomeroomClass } from "@/types";
import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";

export const homeroomClassService = {
    getHomeroomClass: async (): Promise<HomeroomClass> => {
        const response = await axiosInstance.get<HomeroomClass>(
            API_ROUTES.TEACHER_BOOK.HOMEROOM_CLASS
        );
        return response.data;
    },
};