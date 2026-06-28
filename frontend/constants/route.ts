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
    EXPORT_TEMPLATE: "/teacher-book/students/export-template",
    IMPORT: "/teacher-book/students/import",
  },
  GRADEBOOK: {
    MY_CLASSES: "/gradebook/my-classes",
    SUBJECT_ASSIGNMENTS: "/gradebook/subject-assignments",
    BY_ASSIGNMENT: (assignmentId: number | string) => `/gradebook/${assignmentId}`,
    SUBMIT: (assignmentId: number | string) => `/gradebook/${assignmentId}/submit`,
    EXPORT: "/gradebook/export",
    IMPORT: "/gradebook/import",
    PREVIEW_IMPORT: "/gradebook/import/preview",
    PROOFS: (assignmentId: number | string, studentId: number | string) => `/gradebook/${assignmentId}/students/${studentId}/proofs`,
    DELETE_PROOF: (assignmentId: number | string, studentId: number | string, mediaId: number | string) => `/gradebook/${assignmentId}/students/${studentId}/proofs/${mediaId}`,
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
