import axiosInstance from "@/utils/axiosInstance";
import { API_ROUTES } from "@/constants/route";
import { Province, Ward } from "@/types";

export const addressService = {
  getProvinces: async (): Promise<Province[]> => {
    const res = await axiosInstance.get<{ provinces: Province[] }>(
      API_ROUTES.ADDRESS.PROVINCES,
    );
    return res.data.provinces;
  },

  getWards: async (provinceCode: string | number): Promise<Ward[]> => {
    const res = await axiosInstance.get<{ wards: Ward[] }>(
      API_ROUTES.ADDRESS.WARDS(provinceCode),
    );
    return res.data.wards;
  },
};
