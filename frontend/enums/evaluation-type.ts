export enum EvaluationType {
  SCORE = "SCORE",
  REMARK = "REMARK",
}

export function getEvaluationTypeLabel(
  type: EvaluationType | string | null,
): string {
  switch (type) {
    case EvaluationType.SCORE:
      return "Điểm số";
    case EvaluationType.REMARK:
      return "Nhận xét";
    default:
      return "N/A";
  }
}

export function getEvaluationTypeBadgeClass(
  type: EvaluationType | string | null,
): string {
  switch (type) {
    case EvaluationType.SCORE:
      return "bg-blue-100 text-blue-800 border-blue-200";
    case EvaluationType.REMARK:
      return "bg-purple-100 text-purple-800 border-purple-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
}
