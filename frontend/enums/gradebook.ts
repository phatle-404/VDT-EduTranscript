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
