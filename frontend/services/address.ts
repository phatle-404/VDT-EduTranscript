import { API_ROUTES } from "@/constants/route";
import { Province, District, Ward } from "@/types";

export const addressService = {
  getProvinces: async (): Promise<Province[]> => {
    const res = await fetch(API_ROUTES.ADDRESS.PROVINCES);
    if (!res.ok) throw new Error("Failed to load provinces");
    return res.json();
  },

  getDistricts: async (provinceCode: string | number): Promise<District[]> => {
    const res = await fetch(API_ROUTES.ADDRESS.DISTRICTS(provinceCode));
    if (!res.ok) throw new Error("Failed to load districts");
    const data = await res.json();
    return data.districts || [];
  },

  getWards: async (districtCode: string | number): Promise<Ward[]> => {
    const res = await fetch(API_ROUTES.ADDRESS.WARDS(districtCode));
    if (!res.ok) throw new Error("Failed to load wards");
    const data = await res.json();
    return data.wards || [];
  },
};
