"use client";

import { ClassStudentStatus } from "@/enums/class-student-statuses";
import { cn } from "@/lib/utils";

interface StatusTabsProps {
  activeStatus: ClassStudentStatus;
  counts: {
    active: number;
    transferred: number;
    withdrawn: number;
  };
  onStatusChange: (status: ClassStudentStatus) => void;
}

export function StatusTabs({
  activeStatus,
  counts,
  onStatusChange,
}: StatusTabsProps) {
  const tabs = [
    {
      status: ClassStudentStatus.ACTIVE,
      label: "Đang học",
      count: counts.active,
    },
    {
      status: ClassStudentStatus.TRANSFERRED,
      label: "Đã chuyển",
      count: counts.transferred,
    },
    {
      status: ClassStudentStatus.WITHDRAWN,
      label: "Thôi học",
      count: counts.withdrawn,
    },
  ];

  return (
    <div className="border-b border-border bg-secondary/15 px-4 flex flex-nowrap gap-1 overflow-x-auto scrollbar-none">
      {tabs.map((tab) => (
        <button
          key={tab.status}
          onClick={() => onStatusChange(tab.status)}
          className={cn(
            "px-4 py-3 text-xs font-semibold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
            activeStatus === tab.status
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-bold font-mono transition-colors",
              activeStatus === tab.status
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {tab.count}
          </span>
        </button>
      ))}
    </div>
  );
}
