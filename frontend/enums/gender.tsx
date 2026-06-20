import * as React from "react";

export enum Gender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  OTHER = "OTHER",
}

export function getGenderLabel(gender: Gender): string {
  switch (gender) {
    case Gender.MALE:
      return "Nam";
    case Gender.FEMALE:
      return "Nữ";
    case Gender.OTHER:
      return "Khác";
    default:
      return "Không xác định";
  }
}

export function getGenderBadge(gender: Gender): React.ReactNode {
  switch (gender) {
    case Gender.MALE:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2 py-0.5 text-[10px] font-bold tracking-wide bg-blue-500/5 text-blue-700 border border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30">
          Nam
        </span>
      );
    case Gender.FEMALE:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2 py-0.5 text-[10px] font-bold tracking-wide bg-[#B57A38]/5 text-[#B57A38] border border-[#B57A38]/20 dark:bg-[#B57A38]/10 dark:text-[#B57A38] dark:border-[#B57A38]/30">
          Nữ
        </span>
      );
    case Gender.OTHER:
      return (
        <span className="inline-flex items-center rounded-[4px] px-2 py-0.5 text-[10px] font-bold tracking-wide bg-zinc-500/5 text-zinc-700 border border-zinc-500/20 dark:bg-zinc-500/10 dark:text-zinc-400 dark:border-zinc-500/30">
          Khác
        </span>
      );
    default:
      return null;
  }
}

export const getAllGenders = (): Array<{
  value: Gender;
  label: string;
  badge: React.ReactNode;
}> => {
  return Object.values(Gender).map((g) => ({
    value: g,
    label: getGenderLabel(g),
    badge: getGenderBadge(g),
  }));
};
