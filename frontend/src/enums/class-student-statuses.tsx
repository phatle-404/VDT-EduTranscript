import * as React from "react";

export enum ClassStudentStatus {
  ACTIVE = "ACTIVE",
  TRANSFERRED = "TRANSFERRED",
  WITHDRAWN = "WITHDRAWN",
}

export function getClassStudentStatusLabel(status: ClassStudentStatus): string {
  switch (status) {
    case ClassStudentStatus.ACTIVE:
      return "Đang học";
    case ClassStudentStatus.TRANSFERRED:
      return "Đã chuyển";
    case ClassStudentStatus.WITHDRAWN:
      return "Thôi học";
    default:
      return "Không xác định";
  }
}

export function getClassStudentStatusBadge(
  status: ClassStudentStatus,
): React.ReactNode {
  switch (status) {
    case ClassStudentStatus.ACTIVE:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-emerald-500/5 text-emerald-700 border border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30">
          Đang học
        </span>
      );
    case ClassStudentStatus.TRANSFERRED:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-amber-500/5 text-amber-700 border border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30">
          Đã chuyển
        </span>
      );
    case ClassStudentStatus.WITHDRAWN:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-destructive/5 text-destructive border border-destructive/20 dark:bg-destructive/10 dark:border-destructive/30">
          Thôi học
        </span>
      );
    default:
      return null;
  }
}

export const getAllClassStudentStatuses = (): Array<{
  value: ClassStudentStatus;
  label: string;
  badge: React.ReactNode;
}> => {
  return Object.values(ClassStudentStatus).map((s) => ({
    value: s,
    label: getClassStudentStatusLabel(s),
    badge: getClassStudentStatusBadge(s),
  }));
};
