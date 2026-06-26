"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { SubjectAssignment } from "@/types/gradebook";

interface SubjectTabsProps {
  assignments: SubjectAssignment[];
  selectedAssignmentId: number | null;
  onSelect: (assignmentId: number) => void;
  isLoading?: boolean;
  rightSlot?: React.ReactNode;
}

export function SubjectTabs({ assignments, selectedAssignmentId, onSelect, isLoading, rightSlot }: SubjectTabsProps) {
  const groupedBySubject = React.useMemo(() => {
    const map = new Map<string, SubjectAssignment[]>();
    assignments.forEach((a) => {
      const existing = map.get(a.subject.name) || [];
      existing.push(a);
      map.set(a.subject.name, existing);
    });
    return map;
  }, [assignments]);

  if (isLoading) {
    return (
      <div className="border-b border-border bg-secondary/15 px-4 flex items-center gap-1">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="px-4 py-3 h-10 animate-pulse bg-muted rounded" />
        ))}
        <div className="ml-auto">{rightSlot}</div>
      </div>
    );
  }

  if (assignments.length === 0) return null;

  return (
    <div className="border-b border-border bg-secondary/15 px-4 flex items-center flex-wrap gap-1 overflow-x-auto scrollbar-none">
      {Array.from(groupedBySubject.entries()).map(([subjectName, subjectAssignments]) => {
        const firstAssignment = subjectAssignments[0];
        const isActive = subjectAssignments.some((a) => a.id === selectedAssignmentId);

        return (
          <button
            key={subjectName}
            onClick={() => onSelect(firstAssignment.id)}
            className={cn(
              "px-4 py-3 text-xs font-bold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
              isActive
                ? "border-primary text-primary bg-primary/5"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/50"
            )}
          >
            {subjectName}
          </button>
        );
      })}
      {rightSlot && <div className="ml-auto">{rightSlot}</div>}
    </div>
  );
}
