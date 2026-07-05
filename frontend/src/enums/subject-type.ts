export enum SubjectType {
  CORE = "CORE",
  SECONDARY = "SECONDARY",
}

export function getSubjectTypeLabel(type: SubjectType | string | null): string {
  switch (type) {
    case SubjectType.CORE:
      return "Bắt buộc";
    case SubjectType.SECONDARY:
      return "Tự chọn";
    default:
      return "N/A";
  }
}

export function getSubjectTypeBadgeClass(
  type: SubjectType | string | null,
): string {
  switch (type) {
    case SubjectType.CORE:
      return "bg-blue-100 text-blue-800 border-blue-200";
    case SubjectType.SECONDARY:
      return "bg-purple-100 text-purple-800 border-purple-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
}
