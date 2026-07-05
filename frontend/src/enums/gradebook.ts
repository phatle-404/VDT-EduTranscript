export enum GradebookStatus {
  DRAFT = "DRAFT",
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export const getGradebookStatusLabel: Record<GradebookStatus, string> = {
  [GradebookStatus.DRAFT]: "Nháp",
  [GradebookStatus.PENDING]: "Chờ phê duyệt",
  [GradebookStatus.APPROVED]: "Đã phê duyệt",
  [GradebookStatus.REJECTED]: "Bị từ chối",
};

export enum EvaluationType {
  SCORE = "SCORE",
  REMARK = "REMARK",
}

export const getEvaluationTypeLabel: Record<EvaluationType, string> = {
  [EvaluationType.SCORE]: "Điểm số",
  [EvaluationType.REMARK]: "Nhận xét",
};

export enum Semester {
  SEMESTER_1 = "SEMESTER_1",
  SEMESTER_2 = "SEMESTER_2",
}

export const getSemesterLabel: Record<Semester, string> = {
  [Semester.SEMESTER_1]: "Học kỳ 1",
  [Semester.SEMESTER_2]: "Học kỳ 2",
};

export const MAX_PAGE_SIZE = 50;
export const SKELETON_ROW_COUNT = 8;
export const MAX_VISIBLE_PAGES = 7;
export const PAGINATION_DELTA = 1;
