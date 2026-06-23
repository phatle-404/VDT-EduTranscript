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
    PROVINCES: "/addresses/provinces",
    WARDS: (provinceCode: string | number) => `/addresses/provinces/${provinceCode}/wards`,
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
