import * as React from "react";

export enum Role {
  ADMIN = "ADMIN",
  TEACHER = "TEACHER",
  STUDENT = "STUDENT",
}

export function getRoleLabel(role: Role): string {
  switch (role) {
    case Role.ADMIN:
      return "Quản trị viên";
    case Role.TEACHER:
      return "Giáo viên";
    case Role.STUDENT:
      return "Học sinh";
    default:
      return "Không xác định";
  }
}

export function getRoleBadge(role: Role): React.ReactNode {
  switch (role) {
    case Role.ADMIN:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-blue-500/5 text-blue-700 border border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30">
          Admin
        </span>
      );
    case Role.TEACHER:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-[#B57A38]/5 text-[#B57A38] border border-[#B57A38]/20 dark:bg-[#B57A38]/10 dark:text-[#B57A38] dark:border-[#B57A38]/30">
          Giáo viên
        </span>
      );
    case Role.STUDENT:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide bg-emerald-500/5 text-emerald-700 border border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30">
          Học sinh
        </span>
      );
    default:
      return null;
  }
}

export const getAllRoles = (): Array<{
  value: Role;
  label: string;
  badge: React.ReactNode;
}> => {
  return Object.values(Role).map((r) => ({
    value: r,
    label: getRoleLabel(r),
    badge: getRoleBadge(r),
  }));
};
