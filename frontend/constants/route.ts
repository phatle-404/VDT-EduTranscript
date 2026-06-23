export const API_ROUTES = {
  AUTH: {
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
  },
  USERS: {
    ME: "/users/me",
  },
  TEACHER_BOOK: {
    HOMEROOM_CLASS: "/teacher-book/homeroom-class",
    STUDENTS: "/teacher-book/students",
  },
  ADDRESS: {
    PROVINCES: "https://provinces.open-api.vn/api/p/",
    DISTRICTS: (provinceCode: string | number) => `https://provinces.open-api.vn/api/p/${provinceCode}?depth=2`,
    WARDS: (districtCode: string | number) => `https://provinces.open-api.vn/api/d/${districtCode}?depth=2`,
  }
} as const;

export const APP_ROUTES = {
  AUTH: {
    LOGIN: "/auth/login",
  },
  ADMIN: "/admin",
  TEACHER: "/teacher",
  STUDENT: "/student",
} as const;
