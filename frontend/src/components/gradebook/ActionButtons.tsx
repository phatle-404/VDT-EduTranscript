"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Save, Download, Upload, CheckSquare } from "lucide-react";
import { GradebookStatus } from "@/enums/gradebook";

interface ActionButtonsProps {
  isLoading?: boolean;
  isDirty: boolean;
  isSaving: boolean;
  onSave: () => void;
  onExport: () => void;
  onImport: () => void;
  onSubmit: () => void;
  canSubmit: boolean;
  canSubmitGrades: boolean;
  status?: GradebookStatus;
}

export function ActionButtons({
  isLoading,
  isDirty,
  isSaving,
  onSave,
  onExport,
  onImport,
  onSubmit,
  canSubmit,
  canSubmitGrades,
  status,
}: ActionButtonsProps) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-[72px] rounded-sm" />
        <Skeleton className="h-8 w-[68px] rounded-sm" />
        <Skeleton className="h-8 w-[68px] rounded-sm" />
        <Skeleton className="h-8 w-[68px] rounded-sm" />
      </div>
    );
  }

  const isLocked =
    status === GradebookStatus.PENDING || status === GradebookStatus.APPROVED;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Button
        variant="outline"
        onClick={onImport}
        disabled={isLocked}
        className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer h-8 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Upload className="h-3.5 w-3.5 mr-1" />
        Nhập Excel
      </Button>
      <Button
        variant="outline"
        onClick={onExport}
        className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer h-8"
      >
        <Download className="h-3.5 w-3.5 mr-1" />
        Xuất Excel
      </Button>
      <Button
        onClick={onSave}
        disabled={!isDirty || isSaving || isLocked}
        className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-all cursor-pointer h-8 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {isSaving ? (
          <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
        ) : (
          <Save className="h-3.5 w-3.5 mr-1" />
        )}
        Lưu điểm
      </Button>
      <Button
        onClick={onSubmit}
        disabled={isSaving || isLocked || !canSubmit || !canSubmitGrades}
        className="rounded-sm text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white active:scale-[0.98] transition-all cursor-pointer h-8 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <CheckSquare className="h-3.5 w-3.5 mr-1" />
        Nộp điểm
      </Button>
    </div>
  );
}
