export enum AcademicRank {
  EXCELLENT = "EXCELLENT",
  GOOD = "GOOD",
  FAIR = "FAIR",
  PASS = "PASS",
  FAIL = "FAIL",
}

export function getAcademicRankLabel(
  rank: AcademicRank | string | null,
): string {
  switch (rank) {
    case AcademicRank.EXCELLENT:
      return "Xuất sắc";
    case AcademicRank.GOOD:
      return "Tốt";
    case AcademicRank.FAIR:
      return "Khá";
    case AcademicRank.PASS:
      return "Đạt";
    case AcademicRank.FAIL:
      return "Chưa đạt";
    default:
      return "N/A";
  }
}

export function getAcademicRankBadgeClass(
  rank: AcademicRank | string | null,
): string {
  switch (rank) {
    case AcademicRank.EXCELLENT:
      return "bg-green-100 text-green-800 border-green-200";
    case AcademicRank.GOOD:
      return "bg-blue-100 text-blue-800 border-blue-200";
    case AcademicRank.FAIR:
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case AcademicRank.PASS:
      return "bg-orange-100 text-orange-800 border-orange-200";
    case AcademicRank.FAIL:
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
}

export function getAcademicRankTabCount(rank: AcademicRank): string {
  switch (rank) {
    case AcademicRank.EXCELLENT:
      return "excellent";
    case AcademicRank.GOOD:
      return "good";
    case AcademicRank.FAIR:
      return "fair";
    case AcademicRank.PASS:
      return "pass";
    case AcademicRank.FAIL:
      return "fail";
    default:
      return "unknown";
  }
}

export const ACADEMIC_RANK_TABS = [
  { key: "ALL", label: "Tất cả", filter: "all" },
  { key: AcademicRank.EXCELLENT, label: "Xuất sắc", filter: "excellent" },
  { key: AcademicRank.GOOD, label: "Tốt", filter: "good" },
  { key: AcademicRank.FAIR, label: "Khá", filter: "fair" },
  { key: AcademicRank.PASS, label: "Đạt", filter: "pass" },
  { key: AcademicRank.FAIL, label: "Chưa đạt", filter: "fail" },
  { key: "INCOMPLETE", label: "Chưa đầy đủ", filter: "incomplete" },
] as const;
