"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserPlus, Edit2, FileText, Loader2 } from "lucide-react";
import { getClassStudentStatusBadge } from "@/enums/class-student-statuses";
import { StudentInClass, StudentDetail } from "@/types";
import { cn } from "@/lib/utils";
import StudentDetailView from "./StudentDetailView";
import StudentEditForm from "./StudentEditForm";

interface StudentDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "view" | "edit";
  onModeChange?: (mode: "add" | "view" | "edit") => void;
  student?: StudentInClass;
  onSuccess: () => void;
}

export default function StudentDialog({
  isOpen,
  onOpenChange,
  mode,
  onModeChange,
  student,
  onSuccess,
}: StudentDialogProps) {
  // Cast student type safely to avoid 'any'
  const detailedStudent = student as StudentDetail | undefined;

  const getInitials = (name: string) => {
    const words = name.trim().split(" ");
    const last = words[words.length - 1] ?? "";
    const secondLast = words[words.length - 2] ?? "";
    return `${secondLast[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="lg:max-w-5xl md:max-w-3xl w-[94vw] max-h-[92dvh] overflow-y-auto rounded-sm border-border bg-card p-0 shadow-lg text-foreground focus-visible:outline-none">
        {/* Header với Background Gradient nhẹ ở chế độ Xem hồ sơ */}
        <div
          className={cn(
            "p-6 border-b border-border",
            mode === "view"
              ? "bg-linear-to-b from-accent/30 to-card"
              : "bg-card",
          )}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {mode === "view" && detailedStudent && (
                <div className="h-14 w-14 rounded-sm border border-border bg-secondary flex items-center justify-center font-bold text-primary text-lg shadow-sm">
                  {getInitials(detailedStudent.full_name)}
                </div>
              )}
              <div>
                <DialogTitle className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
                  {mode === "add" && (
                    <>
                      <UserPlus className="h-4 w-4 text-primary" />
                      Thêm Học Sinh Mới
                    </>
                  )}
                  {mode === "view" && (
                    <>
                      <FileText className="h-4 w-4 text-primary" />
                      Hồ Sơ Học Sinh
                    </>
                  )}
                  {mode === "edit" && (
                    <>
                      <Edit2 className="h-4 w-4 text-primary" />
                      Chỉnh Sửa Hồ Sơ
                    </>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-1.5">
                  {mode === "add" &&
                    "Nhập đầy đủ thông tin để thêm học sinh thủ công vào lớp chủ nhiệm."}
                  {mode === "view" &&
                    `Chi tiết học bạ của học sinh ${detailedStudent?.full_name || ""}.`}
                  {mode === "edit" &&
                    `Thay đổi thông tin học bạ của học sinh ${detailedStudent?.full_name || ""}.`}
                </DialogDescription>
              </div>
            </div>

            {/* Trạng thái lớp & nút sửa nhanh khi ở mode view */}
            {mode === "view" && detailedStudent && (
              <div className="flex items-center gap-2 self-start md:self-center">
                {getClassStudentStatusBadge(
                  detailedStudent.class_student_status,
                )}
                {onModeChange && (
                  <Button
                    onClick={() => onModeChange("edit")}
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-sm gap-1.5 text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Sửa hồ sơ
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6">
          {mode !== "add" && !detailedStudent ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <p className="text-xs text-muted-foreground font-medium">
                  Đang tải hồ sơ...
                </p>
              </div>
            </div>
          ) : mode === "view" && detailedStudent ? (
            <div className="space-y-6">
              <StudentDetailView student={detailedStudent} isDialog />
              <div className="flex items-center justify-end border-t border-border pt-4 mt-6">
                <Button
                  onClick={() => onOpenChange(false)}
                  variant="outline"
                  className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
                >
                  Đóng hộp thoại
                </Button>
              </div>
            </div>
          ) : (
            <StudentEditForm
              student={detailedStudent}
              mode={mode as "add" | "edit"}
              isDialog
              onCancel={() => {
                if (mode === "edit" && onModeChange) {
                  onModeChange("view");
                } else {
                  onOpenChange(false);
                }
              }}
              onSuccess={() => {
                onSuccess();
                onOpenChange(false);
              }}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
