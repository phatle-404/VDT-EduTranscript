"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import {
  SubjectAssignment,
  GradebookData,
  StudentGradeRow,
  GradebookFilters,
} from "@/types/gradebook";
import { gradebookService } from "@/services/gradebook";
import {
  MAX_VISIBLE_PAGES,
  PAGINATION_DELTA,
  Semester,
  EvaluationType,
  GradebookStatus,
} from "@/enums/gradebook";
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  DATE_LOCALE,
  SUBMISSION_WINDOW_DAYS,
  MS_PER_DAY,
  DEFAULT_FREQUENT_SCORE_COUNT,
  SCORE_MIN,
  SCORE_MAX,
} from "@/constants/gradebook";
import { useAuth } from "@/contexts/AuthContext";
import { Role } from "@/enums/role";
import {
  FilterBar,
  SubjectTabs,
  GradeTable,
  ActionButtons,
  UnsavedWarning,
  ExportDialog,
  ImportDialog,
  ProofModal,
} from "@/components/gradebook";
import { Media } from "@/types/media";
import { curriculumService } from "@/services/curriculum";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export default function GradebookPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isSubjectTeacher = user?.role === Role.TEACHER;

  const [assignments, setAssignments] = React.useState<SubjectAssignment[]>([]);
  const [gradebookData, setGradebookData] =
    React.useState<GradebookData | null>(null);
  const [originalData, setOriginalData] = React.useState<
    StudentGradeRow[] | null
  >(null);
  const [academicYears, setAcademicYears] = React.useState<{ id: number; name: string }[]>([]);
  const [confirmConfig, setConfirmConfig] = React.useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void | Promise<void>;
    variant?: "default" | "destructive";
  }>({
    open: false,
    title: "",
    description: "",
    onConfirm: () => {},
  });

  const realtimeSemester = React.useMemo(() => {
    const month = new Date().getMonth();
    return month <= 0 || month >= 8 ? Semester.SEMESTER_1 : Semester.SEMESTER_2;
  }, []);

  const getDefaultFilters = React.useCallback((): GradebookFilters => {
    const now = new Date();
    const month = now.getMonth();
    const startYear = month >= 8 ? now.getFullYear() : now.getFullYear() - 1;
    const academicYear = `${startYear}-${startYear + 1}`;
    const semester = isSubjectTeacher ? realtimeSemester : "";
    return {
      academic_year: academicYear,
      class_id: null,
      semester,
      subject_id: null,
    };
  }, [isSubjectTeacher, realtimeSemester]);

  const [filters, setFilters] =
    React.useState<GradebookFilters>(getDefaultFilters);

  const [selectedAssignmentId, setSelectedAssignmentId] = React.useState<
    number | null
  >(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE);
  const [refreshKey, setRefreshKey] = React.useState(0);

  const [isLoadingAssignments, setIsLoadingAssignments] = React.useState(true);
  const [isLoadingGradebook, setIsLoadingGradebook] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [exportOpen, setExportOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);

  // Proof Modal state
  const [isProofModalOpen, setIsProofModalOpen] = React.useState(false);
  const [selectedStudentForProof, setSelectedStudentForProof] =
    React.useState<StudentGradeRow | null>(null);
  const [initialProofType, setInitialProofType] = React.useState<
    "MIDTERM" | "FINAL" | "FREQUENT"
  >("MIDTERM");
  const [scoreIndexForProof, setScoreIndexForProof] = React.useState<
    number | undefined
  >(undefined);

  const handleManageProofs = React.useCallback(
    (
      student: StudentGradeRow,
      initialType: "MIDTERM" | "FINAL" | "FREQUENT",
      scoreIndex?: number,
    ) => {
      setSelectedStudentForProof(student);
      setInitialProofType(initialType);
      setScoreIndexForProof(scoreIndex);
      setIsProofModalOpen(true);
    },
    [],
  );

  const handleProofsUpdated = React.useCallback(
    (studentId: number, updatedProofs: Media[]) => {
      if (!gradebookData) return;

      const updatedStudents = gradebookData.students.map((s) => {
        if (s.student_id === studentId) {
          const updatedStudent = { ...s, score_proofs: updatedProofs };
          if (
            selectedStudentForProof &&
            selectedStudentForProof.student_id === studentId
          ) {
            setSelectedStudentForProof(updatedStudent);
          }
          return updatedStudent;
        }
        return s;
      });

      setGradebookData({
        ...gradebookData,
        students: updatedStudents,
      });

      if (originalData) {
        const updatedOriginal = originalData.map((s) =>
          s.student_id === studentId
            ? { ...s, score_proofs: updatedProofs }
            : s,
        );
        setOriginalData(updatedOriginal);
      }
    },
    [gradebookData, originalData, selectedStudentForProof],
  );

  const isDirty = React.useMemo(() => {
    if (!originalData || !gradebookData) return false;
    if (originalData.length !== gradebookData.students.length) return true;
    return originalData.some((orig, i) => {
      const curr = gradebookData.students[i];
      if (!curr) return true;
      if (orig.score_midterm !== curr.score_midterm) return true;
      if (orig.score_final !== curr.score_final) return true;
      if (orig.remark !== curr.remark) return true;
      if (orig.frequent_scores.length !== curr.frequent_scores.length)
        return true;
      return orig.frequent_scores.some((s, j) => s !== curr.frequent_scores[j]);
    });
  }, [originalData, gradebookData]);

  const canSubmitGrades = React.useMemo(() => {
    if (!gradebookData) return false;
    const { students, subject } = gradebookData;
    const { frequent_score_count, evaluation_type } = subject;

    for (const student of students) {
      if (
        student.frequent_scores.length < frequent_score_count ||
        student.frequent_scores.some((s) => s === null) ||
        student.score_midterm === null ||
        student.score_final === null
      ) {
        return false;
      }


      if (evaluation_type === EvaluationType.SCORE) {
        for (const s of student.frequent_scores) {
          if (s === null || s < SCORE_MIN || s > SCORE_MAX) return false;
        }
        if (
          student.score_midterm < SCORE_MIN ||
          student.score_midterm > SCORE_MAX ||
          student.score_final < SCORE_MIN ||
          student.score_final > SCORE_MAX
        ) {
          return false;
        }
      } else {
        for (const s of student.frequent_scores) {
          if (s !== null && s !== 0 && s !== 1) return false;
        }
        if (
          student.score_midterm !== null &&
          student.score_midterm !== 0 &&
          student.score_midterm !== 1
        )
          return false;
        if (
          student.score_final !== null &&
          student.score_final !== 0 &&
          student.score_final !== 1
        )
          return false;
      }
    }

    return true;
  }, [gradebookData]);

  const totalStudents = gradebookData?.students.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalStudents / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalStudents);
  const paginatedStudents = React.useMemo(
    () => gradebookData?.students.slice(startIdx, endIdx) ?? [],
    [gradebookData, startIdx, endIdx],
  );

  const pageRange = React.useMemo((): (number | "ellipsis")[] => {
    if (totalPages <= MAX_VISIBLE_PAGES)
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    const range: (number | "ellipsis")[] = [];
    range.push(1);
    if (safePage - PAGINATION_DELTA > 2) range.push("ellipsis");
    for (
      let i = Math.max(2, safePage - PAGINATION_DELTA);
      i <= Math.min(totalPages - 1, safePage + PAGINATION_DELTA);
      i++
    ) {
      range.push(i);
    }
    if (safePage + PAGINATION_DELTA < totalPages - 1) range.push("ellipsis");
    if (totalPages > 1) range.push(totalPages);
    return range;
  }, [safePage, totalPages]);

  React.useEffect(() => {
    let isMounted = true;
    curriculumService.getAcademicYears()
      .then((years) => {
        if (isMounted) {
          setAcademicYears(years);
        }
      })
      .catch((err) => {
        console.error("Error fetching academic years:", err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const loadAssignments = async () => {
      setIsLoadingAssignments(true);
      try {
        const data = await gradebookService.getSubjectAssignments(filters);
        if (!cancelled) {
          setAssignments(data);
          if (data.length > 0) {
            if (!filters.class_id || !filters.semester) {
              const updates: Partial<GradebookFilters> = {};
              if (!filters.class_id) updates.class_id = data[0].class.id;
              if (!filters.semester) {
                const uniqueSemesters = [
                  ...new Set(data.map((a) => a.semester.name)),
                ];
                updates.semester = uniqueSemesters[0] || "";
              }
              setFilters((prev) => ({ ...prev, ...updates }));
            } else if (!selectedAssignmentId) {
              setSelectedAssignmentId(data[0].id);
            }
          } else {
            setSelectedAssignmentId(null);
            setGradebookData(null);
          }
        }
      } catch {
        if (!cancelled) {
          toast.error("Không thể tải danh sách phân công môn học");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingAssignments(false);
        }
      }
    };
    loadAssignments();
    return () => {
      cancelled = true;
    };
  }, [filters, selectedAssignmentId]);

  React.useEffect(() => {
    if (!selectedAssignmentId) {
      return;
    }

    const controller = new AbortController();
    const loadGradebook = async () => {
      setIsLoadingGradebook(true);
      setGradebookData(null);
      setOriginalData(null);
      try {
        const data =
          await gradebookService.getGradebookData(selectedAssignmentId);
        if (!controller.signal.aborted) {
          setGradebookData(data);
          setOriginalData(
            data
              ? data.students.map((s) => ({
                  ...s,
                  frequent_scores: [...s.frequent_scores],
                }))
              : null,
          );
          setCurrentPage(1);
        }
      } catch {
        if (!controller.signal.aborted) {
          toast.error("Không thể tải dữ liệu bảng điểm");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingGradebook(false);
        }
      }
    };
    loadGradebook();
    return () => controller.abort();
  }, [selectedAssignmentId, refreshKey]);

  const handleFilterChange = React.useCallback(
    (partial: Partial<GradebookFilters>) => {
      setFilters((prev) => ({ ...prev, ...partial }));
      setSelectedAssignmentId(null);
    },
    [],
  );

  const handleSubjectSelect = React.useCallback(
    (assignmentId: number) => {
      if (isDirty) {
        toast.warning(
          "Bạn có thay đổi chưa lưu. Vui lòng lưu trước khi chuyển môn.",
        );
        return;
      }
      setSelectedAssignmentId(assignmentId);
    },
    [isDirty],
  );

  const handleGradesChange = React.useCallback(
    (updatedStudents: StudentGradeRow[]) => {
      if (gradebookData) {
        setGradebookData({ ...gradebookData, students: updatedStudents });
      }
    },
    [gradebookData],
  );

  const handleSave = React.useCallback(async () => {
    if (!gradebookData || !isDirty) return;
    setIsSaving(true);
    try {
      await gradebookService.saveGradebook(
        gradebookData.assignment_id,
        gradebookData.students,
      );
      setOriginalData(
        gradebookData.students.map((s) => ({
          ...s,
          frequent_scores: [...s.frequent_scores],
        })),
      );
      toast.success("Lưu điểm thành công!");
    } catch {
      toast.error("Lưu điểm thất bại. Vui lòng thử lại.");
    } finally {
      setIsSaving(false);
    }
  }, [gradebookData, isDirty]);

  const handleExport = React.useCallback(() => {
    setExportOpen(true);
  }, []);

  const handleImport = React.useCallback(() => {
    setImportOpen(true);
  }, []);

  const handleExportConfirm = React.useCallback(
    async (scope: "class" | "all") => {
      const downloadToastId = toast.loading("Đang chuẩn bị file Excel...");
      try {
        const { blob, filename } = await gradebookService.exportGradebook(
          {
            ...filters,
            subject_id: gradebookData?.subject.id ?? null,
          },
          scope,
        );
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);
        toast.success("Tải file Excel thành công!", { id: downloadToastId });
      } catch (err) {
        console.error("Export error:", err);
        toast.error("Không thể xuất file Excel. Vui lòng thử lại sau.", {
          id: downloadToastId,
        });
      }
    },
    [filters, gradebookData],
  );

  const handleSubmit = React.useCallback(async () => {
    if (!gradebookData) return;

    const performSubmit = async () => {
      setIsSaving(true);
      const submitToast = toast.loading("Đang gửi duyệt sổ điểm...");
      try {
        await gradebookService.submitGradebook(gradebookData.assignment_id);
        toast.success("Nộp điểm thành công và đã khóa sổ điểm!", {
          id: submitToast,
        });
        setRefreshKey((k) => k + 1);
      } catch (err) {
        const error = err as { response?: { data?: { message?: string } } };
        const errMsg = error?.response?.data?.message || "Nộp điểm thất bại.";
        toast.error(errMsg, { id: submitToast });
      } finally {
        setIsSaving(false);
      }
    };

    if (isDirty) {
      setConfirmConfig({
        open: true,
        title: "Tự động lưu & nộp điểm",
        description: "Bạn có một số thay đổi chưa lưu. Hệ thống sẽ tự động Lưu điểm và thực hiện Nộp điểm ngay. Tiếp tục?",
        onConfirm: async () => {
          setIsSaving(true);
          const saveToast = toast.loading("Đang tự động lưu điểm...");
          try {
            await gradebookService.saveGradebook(
              gradebookData.assignment_id,
              gradebookData.students,
            );
            toast.success("Lưu điểm tự động thành công!", { id: saveToast });
            setOriginalData(
              gradebookData.students.map((s) => ({
                ...s,
                frequent_scores: [...s.frequent_scores],
              })),
            );
            await performSubmit();
          } catch (err) {
            const error = err as { response?: { data?: { message?: string } } };
            const errMsg =
              error?.response?.data?.message ||
              "Tự động lưu điểm thất bại. Vui lòng lưu thủ công.";
            toast.error(errMsg, { id: saveToast });
            setIsSaving(false);
          }
        }
      });
    } else {
      setConfirmConfig({
        open: true,
        title: "Xác nhận nộp điểm",
        description: "Bạn có chắc chắn muốn nộp điểm? Sổ điểm sẽ bị khóa chỉnh sửa sau khi nộp.",
        onConfirm: async () => {
          await performSubmit();
        }
      });
    }
  }, [gradebookData, isDirty]);

  const handleImportComplete = React.useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const handleUnsavedConfirm = React.useCallback(() => {
    router.back();
  }, [router]);

  return (
    <div className="space-y-4">
      <UnsavedWarning
        isDirty={isDirty}
        onConfirm={handleUnsavedConfirm}
        onCancel={() => {}}
      />

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="text-xl font-bold text-foreground tracking-tight">
            Sổ điểm
          </h1>
          <p className="text-xs text-muted-foreground">
            Quản lý điểm kiểm tra, bài kiểm tra và nhận xét theo môn học
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
            Năm học:
          </label>
          <Select
            value={filters.academic_year}
            onValueChange={(v) => {
              if (v) handleFilterChange({ academic_year: v });
            }}
            disabled={isLoadingAssignments}
          >
            <SelectTrigger className="w-[130px] rounded-sm h-8 text-xs font-semibold">
              <SelectValue placeholder="Niên khoá" />
            </SelectTrigger>
            <SelectContent>
              {academicYears.length > 0 ? (
                academicYears.map((year) => (
                  <SelectItem key={year.name} value={year.name} className="text-xs">
                    {year.name}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value={filters.academic_year} className="text-xs" disabled>
                  {filters.academic_year}
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      {gradebookData?.status === GradebookStatus.REJECTED && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-semibold rounded-sm animate-pulse">
          <span>
            ⚠️ Bảng điểm bị GVCN trả lại. Lý do từ chối:{" "}
            {gradebookData.rejection_note || "Không có lý do chi tiết."}
          </span>
        </div>
      )}

      {gradebookData?.submission_deadline && (() => {
        const isArchived = typeof gradebookData.days_remaining === "number" && gradebookData.days_remaining < -30;
        const formattedDeadline = new Date(gradebookData.submission_deadline).toLocaleDateString(DATE_LOCALE);
        
        if (isArchived) {
          const isSubmitted = gradebookData.status === GradebookStatus.PENDING || gradebookData.status === GradebookStatus.APPROVED;
          return (
            <div className="p-2.5 text-xs font-semibold rounded-sm border flex items-center justify-between gap-4 bg-neutral-50 border-neutral-200 text-neutral-600">
              <span>
                {isSubmitted
                  ? `📁 Sổ điểm học kỳ đã được nộp/phê duyệt và lưu trữ lịch sử (Hạn chốt sổ: ${formattedDeadline}).`
                  : `❄️ Học kỳ đã kết thúc. Sổ điểm này đã được đóng băng và lưu trữ lịch sử (Hạn chốt sổ: ${formattedDeadline}).`}
              </span>
            </div>
          );
        }

        return (
          <div
            className={cn(
              "p-2.5 text-xs font-semibold rounded-sm border flex items-center justify-between gap-4",
              gradebookData.status === GradebookStatus.PENDING ||
                gradebookData.status === GradebookStatus.APPROVED
                ? "bg-neutral-50 border-neutral-200 text-neutral-600"
                : gradebookData.days_remaining !== null &&
                    gradebookData.days_remaining !== undefined &&
                    gradebookData.days_remaining <= 0
                  ? "bg-red-50 border-red-200 text-red-800"
                  : gradebookData.can_submit
                    ? "bg-amber-50 border-amber-200 text-amber-800"
                    : "bg-neutral-50 border-neutral-200 text-neutral-500",
            )}
          >
            <span>
              {gradebookData.status === GradebookStatus.PENDING ||
              gradebookData.status === GradebookStatus.APPROVED
                ? `Sổ điểm đã được nộp/phê duyệt. Hạn chốt sổ: ${formattedDeadline}`
                : gradebookData.days_remaining !== null &&
                    gradebookData.days_remaining !== undefined &&
                    gradebookData.days_remaining <= 0
                  ? `Đã quá hạn nộp điểm học kỳ (Hạn cuối: ${formattedDeadline}). Sổ điểm đã được tự động khóa chỉnh sửa.`
                  : gradebookData.can_submit
                    ? `Sổ điểm đang mở nộp học kỳ. Vui lòng nộp trước ngày ${formattedDeadline} (Còn ${gradebookData.days_remaining} ngày).`
                    : `Chưa đến thời hạn nộp điểm. Cửa sổ nộp điểm học kỳ sẽ mở trước ngày kết thúc học kỳ ${SUBMISSION_WINDOW_DAYS} ngày (Dự kiến mở từ: ${new Date(new Date(gradebookData.submission_deadline).getTime() - SUBMISSION_WINDOW_DAYS * MS_PER_DAY).toLocaleDateString(DATE_LOCALE)}).`}
            </span>
          </div>
        );
      })()}

      <FilterBar
        assignments={assignments}
        filters={filters}
        onFilterChange={handleFilterChange}
        isLoading={isLoadingAssignments}
        currentRealtimeSemester={
          isSubjectTeacher ? realtimeSemester : undefined
        }
        rightSlot={
          <ActionButtons
            isLoading={isLoadingAssignments}
            isDirty={isDirty}
            isSaving={isSaving}
            onSave={handleSave}
            onExport={handleExport}
            onImport={handleImport}
            onSubmit={handleSubmit}
            canSubmit={gradebookData?.can_submit ?? false}
            canSubmitGrades={canSubmitGrades}
            status={gradebookData?.status}
          />
        }
      />

      {!isLoadingAssignments && assignments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-card border border-border rounded-sm space-y-4 animate-fade-in">
          <div className="p-4 bg-muted/60 text-muted-foreground rounded-full">
            <span className="text-3xl">📚</span>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">
              Không tìm thấy phân công giảng dạy
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
              Bạn chưa được phân công giảng dạy môn học nào trong niên khóa{" "}
              <span className="font-semibold text-foreground">{filters.academic_year}</span>.
              Vui lòng liên hệ với Quản trị viên (Admin) để cấu hình lớp dạy.
            </p>
          </div>
        </div>
      ) : (
        <Card className="rounded-sm border border-border bg-card shadow-none overflow-hidden animate-fade-in-up">
          <SubjectTabs
            assignments={assignments}
            selectedAssignmentId={selectedAssignmentId}
            onSelect={handleSubjectSelect}
            isLoading={isLoadingAssignments}
          />

          <CardContent className="p-0">
            <GradeTable
              students={paginatedStudents}
              frequentScoreCount={
                gradebookData?.subject.frequent_score_count ??
                DEFAULT_FREQUENT_SCORE_COUNT
              }
              onGradesChange={handleGradesChange}
              isLoading={isLoadingGradebook}
              evaluationType={
                gradebookData?.subject.evaluation_type ?? EvaluationType.SCORE
              }
              isLocked={
                gradebookData?.status === GradebookStatus.PENDING ||
                gradebookData?.status === GradebookStatus.APPROVED ||
                (gradebookData?.days_remaining !== null &&
                  gradebookData?.days_remaining !== undefined &&
                  gradebookData.days_remaining <= 0)
              }
              onManageProofs={handleManageProofs}
            />

            {!isLoadingGradebook && gradebookData && (
              <div className="flex items-center justify-between px-4 py-3.5 border-t border-border bg-card flex-wrap gap-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                  <span>
                    Hiển thị{" "}
                    <span className="font-semibold text-foreground font-mono">
                      {totalStudents === 0 ? 0 : startIdx + 1}
                    </span>
                    {" – "}
                    <span className="font-semibold text-foreground font-mono">
                      {endIdx}
                    </span>
                    {" / "}
                    <span className="font-semibold text-foreground font-mono">
                      {totalStudents}
                    </span>
                    {" học sinh"}
                  </span>
                  <Select
                    value={String(pageSize)}
                    onValueChange={(v) => {
                      if (v) {
                        setPageSize(Number(v));
                        setCurrentPage(1);
                      }
                    }}
                  >
                    <SelectTrigger className="w-16 rounded-sm border-border bg-background hover:bg-secondary h-7 text-xs font-semibold focus:ring-1 focus:ring-ring/50 transition-all cursor-pointer">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAGE_SIZE_OPTIONS.map((n) => (
                        <SelectItem key={n} value={String(n)} className="text-xs">
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span>dòng / trang</span>
                </div>

                <Pagination className="w-auto mx-0 justify-end">
                  <PaginationContent className="gap-1">
                    <PaginationItem>
                      <PaginationPrevious
                        text="Trước"
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          if (safePage > 1) setCurrentPage(safePage - 1);
                        }}
                        className={cn(
                          "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                          safePage === 1 ? "pointer-events-none opacity-40" : "",
                        )}
                      />
                    </PaginationItem>
                    {pageRange.map((page, i) =>
                      page === "ellipsis" ? (
                        <PaginationItem key={`ellipsis-${i}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      ) : (
                        <PaginationItem key={page}>
                          <PaginationLink
                            href="#"
                            isActive={page === safePage}
                            onClick={(e) => {
                              e.preventDefault();
                              setCurrentPage(page as number);
                            }}
                            className={cn(
                              "rounded-sm w-8 h-8 text-xs font-bold font-mono border active:scale-[0.95] transition-all cursor-pointer",
                              page === safePage
                                ? "bg-primary text-primary-foreground border-primary font-bold"
                                : "border-border bg-card hover:bg-secondary text-foreground",
                            )}
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      ),
                    )}
                    <PaginationItem>
                      <PaginationNext
                        text="Sau"
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          if (safePage < totalPages) setCurrentPage(safePage + 1);
                        }}
                        className={cn(
                          "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                          safePage === totalPages
                            ? "pointer-events-none opacity-40"
                            : "",
                        )}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <ExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        subjectName={gradebookData?.subject.name ?? ""}
        className={gradebookData?.class_name ?? ""}
        semesterName={gradebookData?.semester_name ?? ""}
        onExport={handleExportConfirm}
      />

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImportComplete={handleImportComplete}
        filters={{
          ...filters,
          subject_id: gradebookData?.subject.id ?? null,
        }}
      />

      <ProofModal
        open={isProofModalOpen}
        onOpenChange={setIsProofModalOpen}
        student={selectedStudentForProof}
        assignmentId={selectedAssignmentId ?? 0}
        initialType={initialProofType}
        scoreIndex={scoreIndexForProof}
        isLocked={
          gradebookData?.status === GradebookStatus.PENDING ||
          gradebookData?.status === GradebookStatus.APPROVED ||
          (gradebookData?.days_remaining !== null &&
            gradebookData?.days_remaining !== undefined &&
            gradebookData.days_remaining <= 0)
        }
        onProofsUpdated={handleProofsUpdated}
      />

      <ConfirmDialog
        open={confirmConfig.open}
        onOpenChange={(open) => setConfirmConfig((prev) => ({ ...prev, open }))}
        title={confirmConfig.title}
        description={confirmConfig.description}
        onConfirm={confirmConfig.onConfirm}
        variant={confirmConfig.variant}
      />
    </div>
  );
}
