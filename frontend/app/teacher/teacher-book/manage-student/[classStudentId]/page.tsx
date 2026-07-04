"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Edit2, AlertCircle, Camera, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { studentService } from "@/services/student";
import { StudentDetail } from "@/types";
import { getClassStudentStatusBadge } from "@/enums/class-student-statuses";
import StudentDetailView from "@/components/teacher-book/StudentDetailView";
import StudentEditForm from "@/components/teacher-book/StudentEditForm";
import { cn } from "@/lib/utils";

interface PageProps {
  params: Promise<{
    classStudentId: string;
  }>;
}

function getInitials(name: string): string {
  const words = name.trim().split(" ");
  const last = words[words.length - 1] ?? "";
  const secondLast = words[words.length - 2] ?? "";
  return `${secondLast[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

export default function StudentDetailPage({ params }: PageProps) {
  const router = useRouter();
  const { classStudentId } = React.use(params);
  const numericId = parseInt(classStudentId, 10);

  // States
  const [student, setStudent] = React.useState<StudentDetail | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isEditMode, setIsEditMode] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"general" | "family">(
    "general",
  );

  // Fetch student details
  const loadStudentDetails = React.useCallback(async () => {
    if (isNaN(numericId)) {
      setErrorMsg("Mã số học sinh trong lớp không hợp lệ!");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await studentService.getStudentDetail(numericId);
      setStudent(data);
    } catch (err: unknown) {
      console.error("Lỗi khi tải chi tiết học sinh:", err);
      const errorWithResponse = err as {
        response?: { status?: number; data?: { message?: string } };
      };
      if (errorWithResponse.response?.status === 403) {
        setErrorMsg(
          "Bạn không có quyền truy cập hồ sơ học sinh này (không thuộc lớp chủ nhiệm của bạn).",
        );
      } else {
        setErrorMsg(
          errorWithResponse.response?.data?.message ||
            "Không thể tải hồ sơ học sinh. Vui lòng thử lại sau.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [numericId]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      loadStudentDetails();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStudentDetails]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Back Button Skeleton */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-32 rounded-sm" />
          <Skeleton className="h-9 w-24 rounded-sm" />
        </div>

        {/* Profile Card Skeleton */}
        <Card className="rounded-sm border border-border bg-card shadow-none">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
              <Skeleton className="h-20 w-20 rounded-[6px]" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-6 w-48 mx-auto sm:mx-0 rounded-sm" />
                <Skeleton className="h-4 w-32 mx-auto sm:mx-0 rounded-sm" />
              </div>
              <Skeleton className="h-9 w-28 rounded-sm" />
            </div>
          </CardContent>
        </Card>

        {/* Tabs Skeleton */}
        <div className="flex gap-2 border-b border-border">
          <Skeleton className="h-10 w-36 rounded-t-sm" />
          <Skeleton className="h-10 w-36 rounded-t-sm" />
        </div>

        {/* Content Panel Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="rounded-sm border border-border bg-card shadow-none h-48 p-6 space-y-4">
            <Skeleton className="h-5 w-32 rounded-sm" />
            <Skeleton className="h-4 w-full rounded-sm" />
            <Skeleton className="h-4 w-2/3 rounded-sm" />
          </Card>
          <Card className="rounded-sm border border-border bg-card shadow-none h-48 p-6 space-y-4">
            <Skeleton className="h-5 w-32 rounded-sm" />
            <Skeleton className="h-4 w-full rounded-sm" />
            <Skeleton className="h-4 w-2/3 rounded-sm" />
          </Card>
        </div>
      </div>
    );
  }

  if (errorMsg || !student) {
    return (
      <Card className="rounded-sm border border-destructive/20 bg-card shadow-none">
        <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-4">
          <div className="p-4 bg-destructive/10 text-destructive rounded-full">
            <AlertCircle className="h-10 w-10 animate-pulse" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">
              Không thể mở hồ sơ học sinh
            </h2>
            <p className="text-xs text-muted-foreground max-w-md">
              {errorMsg || "Lỗi không xác định"}
            </p>
          </div>
          <Button
            onClick={() => router.push("/teacher/teacher-book/manage-student")}
            className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer flex items-center gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Back & Action Bar ──────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <Button
          variant="outline"
          onClick={() => router.push("/teacher/teacher-book/manage-student")}
          className="h-9 rounded-sm border-border bg-card hover:bg-secondary hover:text-primary hover:border-primary/30 gap-1.5 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer shadow-sm group"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
          Quay lại danh sách
        </Button>

        <div className="flex items-center gap-2">
          {getClassStudentStatusBadge(student.class_student_status)}
        </div>
      </div>

      {/* ── Profile Header Card ───────────────────── */}
      <Card className="rounded-sm border border-border bg-card shadow-none relative overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
            {/* Avatar Section */}
            <div className="relative group/avatar">
              <Avatar
                size="default"
                className="h-20 w-20 rounded-[6px] after:rounded-[6px] border-2 border-border/80 shrink-0 shadow-md"
              >
                <AvatarImage
                  src={student.avatar?.image_url ?? undefined}
                  className="rounded-[6px]"
                />
                <AvatarFallback className="rounded-[6px] text-lg font-bold bg-primary/10 text-primary">
                  {getInitials(student.full_name)}
                </AvatarFallback>
              </Avatar>

              {/* Hover Camera Icon (Upload Coming Soon) */}
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      disabled
                      className="absolute inset-0 bg-black/40 text-white rounded-[6px] flex items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-opacity duration-200 cursor-not-allowed"
                    >
                      <Camera className="h-5 w-5" />
                    </button>
                  }
                />
                <TooltipContent
                  side="bottom"
                  className="text-[10px] font-semibold bg-popover border border-border text-popover-foreground rounded-sm py-1 shadow-md"
                >
                  Tính năng sắp ra mắt
                </TooltipContent>
              </Tooltip>
            </div>

            {/* Student metadata */}
            <div className="flex-1 space-y-1">
              <h2 className="text-lg font-black text-foreground tracking-tight flex items-center justify-center sm:justify-start gap-1.5">
                {student.full_name}
                <UserCheck className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
              </h2>
              <div className="text-xs text-muted-foreground font-medium flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
                <span>
                  Mã số:{" "}
                  <span className="font-mono font-bold text-foreground">
                    {student.student_code}
                  </span>
                </span>
                <span className="text-muted-foreground/30">•</span>
                <span>Học sinh lớp chủ nhiệm</span>
              </div>
            </div>

            {/* Toggle Sửa Hồ Sơ (only visible in View Mode) */}
            {!isEditMode && (
              <Button
                variant="outline"
                onClick={() => setIsEditMode(true)}
                className="h-9 rounded-sm border-border bg-card hover:bg-secondary hover:text-primary hover:border-primary/30 gap-1.5 text-xs font-bold active:scale-[0.98] transition-all cursor-pointer shadow-sm shrink-0 group"
              >
                <Edit2 className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                Sửa hồ sơ
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Custom Border Bottom Tabs ────────────── */}
      <div className="border-b border-border bg-secondary/5 px-4 flex gap-1" role="tablist">
        <button
          onClick={() => setActiveTab("general")}
          role="tab"
          aria-selected={activeTab === "general"}
          className={cn(
            "px-4 py-3 text-xs font-bold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
            activeTab === "general"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Thông tin chung
        </button>

        <button
          onClick={() => setActiveTab("family")}
          role="tab"
          aria-selected={activeTab === "family"}
          className={cn(
            "px-4 py-3 text-xs font-bold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
            activeTab === "family"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Thông tin gia đình
        </button>
      </div>

      {/* ── Content View / Edit Form Panel ───────── */}
      <div className="min-h-[250px]">
        {isEditMode ? (
          <StudentEditForm
            student={student}
            activeTab={activeTab}
            onCancel={() => setIsEditMode(false)}
            onSuccess={() => {
              setIsEditMode(false);
              loadStudentDetails();
            }}
          />
        ) : (
          <StudentDetailView student={student} activeTab={activeTab} />
        )}
      </div>
    </div>
  );
}
