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
    MONITORING: "/teacher-book/monitoring",
    MONITORING_SUBJECTS: (classId: number | string) =>
      `/teacher-book/monitoring/subjects/${classId}`,
    MONITORING_EXCEL: "/teacher-book/monitoring/excel",
    MONITORING_DETAIL: (studentId: number | string, term: string) =>
      `/teacher-book/monitoring/student/${studentId}/term/${term}`,
    MONITORING_DISPUTE: "/teacher-book/monitoring/dispute",
    MONITORING_VERIFY: "/teacher-book/monitoring/verify",
  },
  GRADEBOOK: {
    MY_CLASSES: "/gradebook/my-classes",
    SUBJECT_ASSIGNMENTS: "/gradebook/subject-assignments",
    BY_ASSIGNMENT: (assignmentId: number | string) =>
      `/gradebook/${assignmentId}`,
    SUBMIT: (assignmentId: number | string) =>
      `/gradebook/${assignmentId}/submit`,
    EXPORT: "/gradebook/export",
    IMPORT: "/gradebook/import",
    PREVIEW_IMPORT: "/gradebook/import/preview",
    PROOFS: (assignmentId: number | string, studentId: number | string) =>
      `/gradebook/${assignmentId}/students/${studentId}/proofs`,
    DELETE_PROOF: (
      assignmentId: number | string,
      studentId: number | string,
      mediaId: number | string,
    ) => `/gradebook/${assignmentId}/students/${studentId}/proofs/${mediaId}`,
  },
  STUDENT_PORTAL: {
    PROFILE: "/student-portal/profile",
    TRANSCRIPTS: "/student-portal/transcripts",
  },
  ADDRESS: {
    PROVINCES: "/addresses/provinces",
    WARDS: (provinceCode: string | number) =>
      `/addresses/provinces/${provinceCode}/wards`,
  },
  CURRICULUM: {
    ACADEMIC_YEARS: "/curriculum/academic-years",
    SEMESTERS: "/curriculum/semesters",
  },
  ADMIN: {
    USERS: "/admin/users",
    USER: (id: number) => `/admin/users/${id}`,

    CLASSES: "/admin/classes",
    CLASS_SUBJECTS: "/admin/class-subjects",
    CLASS_SAVE_SUBJECTS: (id: number) => `/admin/classes/${id}/save-subjects`,
    CLASS_APPLY_GRADE: (id: number) => `/admin/classes/${id}/apply-grade`,

    SUBJECTS: "/admin/subjects",
    SUBJECT: (id: number) => `/admin/subjects/${id}`,

    YEAR_SUBJECTS: "/admin/year-subjects",
    YEAR_SUBJECT: (id: number) => `/admin/year-subjects/${id}`,

    TEACHERS_BY_SUBJECT: "/admin/teachers/by-subject",
    SUBJECT_ASSIGNMENTS: "/admin/subject-assignments",
    SUBJECT_ASSIGNMENT: (id: number) => `/admin/subject-assignments/${id}`,
  },
} as const;

export const APP_ROUTES = {
  AUTH: {
    LOGIN: "/auth/login",
  },
  ADMIN: "/admin",
  TEACHER: "/teacher",
  STUDENT: "/student",
} as const;
