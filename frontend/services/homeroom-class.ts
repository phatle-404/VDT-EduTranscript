import { HomeroomClass, ImportResultResponse } from "@/types";
import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";

export const homeroomClassService = {
    getHomeroomClass: async (): Promise<HomeroomClass> => {
        const response = await axiosInstance.get<HomeroomClass>(
            API_ROUTES.TEACHER_BOOK.HOMEROOM_CLASS
        );
        return response.data;
    },

    exportTemplate: async (exclude?: string): Promise<Blob> => {
        const response = await axiosInstance.get(API_ROUTES.TEACHER_BOOK.EXPORT_TEMPLATE,
            {
                params: { exclude },
                responseType: 'blob',
            }
        );
        return response.data;
    },

    importFile: async (file: File, importMode: 'CREATE' | 'UPDATE'): Promise<ImportResultResponse> => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('importMode', importMode);

        const response = await axiosInstance.post<ImportResultResponse>(
            API_ROUTES.TEACHER_BOOK.IMPORT,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            }
        );
        return response.data;
    }
};