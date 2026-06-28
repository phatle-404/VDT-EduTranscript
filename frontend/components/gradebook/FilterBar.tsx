"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { SubjectAssignment, GradebookFilters } from "@/types/gradebook";
import { Semester, getSemesterLabel } from "@/enums/gradebook";
import { TOAST_WARNING_DURATION } from "@/constants/gradebook";

interface FilterBarProps {
  assignments: SubjectAssignment[];
  filters: GradebookFilters;
  onFilterChange: (filters: Partial<GradebookFilters>) => void;
  isLoading?: boolean;
  rightSlot?: React.ReactNode;
  currentRealtimeSemester?: string;
}

export function FilterBar({
  assignments,
  filters,
  onFilterChange,
  isLoading,
  rightSlot,
  currentRealtimeSemester,
}: FilterBarProps) {
  const classes = React.useMemo(() => {
    const filtered = filters.academic_year
      ? assignments.filter(
          (a) => a.academic_year.name === filters.academic_year,
        )
      : assignments;
    const classMap = new Map<number, string>();
    filtered.forEach((a) => classMap.set(a.class.id, a.class.name));
    return Array.from(classMap.entries()).map(([id, name]) => ({ id, name }));
  }, [assignments, filters.academic_year]);

  const handleClassChange = (value: string | null) => {
    const classId = value ? Number(value) : null;
    onFilterChange({
      class_id: classId,
      semester: currentRealtimeSemester || "",
      subject_id: null,
    });
  };

  const handleSemesterChange = (value: string) => {
    if (
      currentRealtimeSemester === Semester.SEMESTER_1 &&
      value === Semester.SEMESTER_2
    ) {
      toast.warning("Chỉ xem được Học kỳ hiện tại", {
        duration: TOAST_WARNING_DURATION,
      });
      return;
    }
    onFilterChange({ semester: value, subject_id: null });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-[120px] rounded-sm" />
          <Skeleton className="h-8 w-[200px] rounded-sm" />
        </div>
        <Skeleton className="h-8 w-[140px] rounded-sm" />
      </div>
    );
  }

  const allSemesters = [Semester.SEMESTER_1, Semester.SEMESTER_2];
  const activeSemester =
    filters.semester || currentRealtimeSemester || Semester.SEMESTER_1;
  const isHK2Disabled = currentRealtimeSemester === Semester.SEMESTER_1;

  return (
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
            Lớp:
          </label>
          <Select
            value={filters.class_id ? String(filters.class_id) : undefined}
            onValueChange={handleClassChange}
            disabled={isLoading || !filters.academic_year}
            items={classes.map((c) => ({ value: String(c.id), label: c.name }))}
          >
            <SelectTrigger className="w-[120px] rounded-sm h-8 text-xs font-semibold">
              <SelectValue placeholder="Chọn lớp" />
            </SelectTrigger>
            <SelectContent>
              {classes.map((c) => (
                <SelectItem key={c.id} value={String(c.id)} className="text-xs">
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Tabs value={activeSemester} onValueChange={handleSemesterChange}>
          <TabsList variant="line" className="h-8">
            {allSemesters.map((s) => {
              const isDisabled = isHK2Disabled && s === Semester.SEMESTER_2;
              return (
                <TabsTrigger
                  key={s}
                  value={s}
                  disabled={isDisabled}
                  className={cn(
                    "text-xs font-bold px-3",
                    isDisabled ? "opacity-40 cursor-not-allowed" : "",
                  )}
                >
                  {getSemesterLabel[s as Semester]}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </div>

      {rightSlot}
    </div>
  );
}
