import * as React from "react";

export enum StudentStatus {
  ACTIVE = "ACTIVE",
  TRANSFERRED_OUT = "TRANSFERRED_OUT",
  DROPPED = "DROPPED",
  GRADUATED = "GRADUATED",
}

export function getStudentStatusLabel(status: StudentStatus): string {
  switch (status) {
    case StudentStatus.ACTIVE:
      return "Đang học";
    case StudentStatus.TRANSFERRED_OUT:
      return "Đã chuyển";
    case StudentStatus.DROPPED:
      return "Thôi học";
    case StudentStatus.GRADUATED:
      return "Tốt nghiệp";
    default:
      return "Không xác định";
  }
}

export function getStudentStatusBadge(status: StudentStatus): React.ReactNode {
  switch (status) {
    case StudentStatus.ACTIVE:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-emerald-500/5 text-emerald-700 border border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30">
          Đang học
        </span>
      );
    case StudentStatus.TRANSFERRED_OUT:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-amber-500/5 text-amber-700 border border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30">
          Đã chuyển
        </span>
      );
    case StudentStatus.DROPPED:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-destructive/5 text-destructive border border-destructive/20 dark:bg-destructive/10 dark:border-destructive/30">
          Thôi học
        </span>
      );
    case StudentStatus.GRADUATED:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-primary/5 text-primary border border-primary/20 dark:bg-primary/10 dark:border-primary/30">
          Tốt nghiệp
        </span>
      );
    default:
      return null;
  }
}

export const getAllStudentStatuses = (): Array<{
  value: StudentStatus;
  label: string;
  badge: React.ReactNode;
}> => {
  return Object.values(StudentStatus).map((s) => ({
    value: s,
    label: getStudentStatusLabel(s),
    badge: getStudentStatusBadge(s),
  }));
};
