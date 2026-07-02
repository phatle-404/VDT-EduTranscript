export enum DisputeStatus {
  PENDING = "PENDING",
  RESOLVED = "RESOLVED",
  REJECTED = "REJECTED",
}

export function getDisputeStatusLabel(
  status: DisputeStatus | string | null,
): string {
  switch (status) {
    case DisputeStatus.PENDING:
      return "Chờ xử lý";
    case DisputeStatus.RESOLVED:
      return "Đã xử lý";
    case DisputeStatus.REJECTED:
      return "Từ chối";
    default:
      return "N/A";
  }
}

export function getDisputeStatusBadgeClass(
  status: DisputeStatus | string | null,
): string {
  switch (status) {
    case DisputeStatus.PENDING:
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case DisputeStatus.RESOLVED:
      return "bg-green-100 text-green-800 border-green-200";
    case DisputeStatus.REJECTED:
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
}
