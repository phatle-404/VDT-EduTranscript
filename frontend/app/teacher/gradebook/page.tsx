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
import { SubjectAssignment, GradebookData, StudentGradeRow, GradebookFilters } from "@/types/gradebook";
import { gradebookService } from "@/services/gradebook";
import { MAX_VISIBLE_PAGES, PAGINATION_DELTA, Semester } from "@/enums/gradebook";
import { useAuth } from "@/contexts/AuthContext";
import { Role } from "@/enums/role";
import { FilterBar } from "@/components/gradebook/FilterBar";
import { SubjectTabs } from "@/components/gradebook/SubjectTabs";
import { GradeTable } from "@/components/gradebook/GradeTable";
import { ActionButtons } from "@/components/gradebook/ActionButtons";
import { UnsavedWarning } from "@/components/gradebook/UnsavedWarning";
import { ExportDialog } from "@/components/gradebook/ExportDialog";
import { ImportDialog } from "@/components/gradebook/ImportDialog";

export default function GradebookPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isSubjectTeacher = user?.role === Role.TEACHER;

  const [assignments, setAssignments] = React.useState<SubjectAssignment[]>([]);
  const [gradebookData, setGradebookData] = React.useState<GradebookData | null>(null);
  const [originalData, setOriginalData] = React.useState<StudentGradeRow[] | null>(null);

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
    return { academic_year: academicYear, class_id: null, semester, subject_id: null };
  }, [isSubjectTeacher, realtimeSemester]);

  const [filters, setFilters] = React.useState<GradebookFilters>(getDefaultFilters);

  const [selectedAssignmentId, setSelectedAssignmentId] = React.useState<number | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);
  const [refreshKey, setRefreshKey] = React.useState(0);

  const [isLoadingAssignments, setIsLoadingAssignments] = React.useState(true);
  const [isLoadingGradebook, setIsLoadingGradebook] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [exportOpen, setExportOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);

  const isDirty = React.useMemo(() => {
    if (!originalData || !gradebookData) return false;
    if (originalData.length !== gradebookData.students.length) return true;
    return originalData.some((orig, i) => {
      const curr = gradebookData.students[i];
      if (!curr) return true;
      if (orig.score_midterm !== curr.score_midterm) return true;
      if (orig.score_final !== curr.score_final) return true;
      if (orig.remark !== curr.remark) return true;
      if (orig.frequent_scores.length !== curr.frequent_scores.length) return true;
      return orig.frequent_scores.some((s, j) => s !== curr.frequent_scores[j]);
    });
  }, [originalData, gradebookData]);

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
    if (totalPages <= MAX_VISIBLE_PAGES) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const range: (number | "ellipsis")[] = [];
    range.push(1);
    if (safePage - PAGINATION_DELTA > 2) range.push("ellipsis");
    for (let i = Math.max(2, safePage - PAGINATION_DELTA); i <= Math.min(totalPages - 1, safePage + PAGINATION_DELTA); i++) {
      range.push(i);
    }
    if (safePage + PAGINATION_DELTA < totalPages - 1) range.push("ellipsis");
    if (totalPages > 1) range.push(totalPages);
    return range;
  }, [safePage, totalPages]);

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
                const uniqueSemesters = [...new Set(data.map((a) => a.semester.name))];
                updates.semester = uniqueSemesters[0] || "";
              }
              setFilters((prev) => ({ ...prev, ...updates }));
            } else if (!selectedAssignmentId) {
              setSelectedAssignmentId(data[0].id);
            }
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
    return () => { cancelled = true; };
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
        const data = await gradebookService.getGradebookData(selectedAssignmentId);
        if (!controller.signal.aborted) {
          setGradebookData(data);
          setOriginalData(data ? data.students.map((s) => ({ ...s, frequent_scores: [...s.frequent_scores] })) : null);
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

  const handleFilterChange = React.useCallback((partial: Partial<GradebookFilters>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
    setSelectedAssignmentId(null);
  }, []);

  const handleSubjectSelect = React.useCallback((assignmentId: number) => {
    if (isDirty) {
      toast.warning("Bạn có thay đổi chưa lưu. Vui lòng lưu trước khi chuyển môn.");
      return;
    }
    setSelectedAssignmentId(assignmentId);
  }, [isDirty]);

  const handleGradesChange = React.useCallback((updatedStudents: StudentGradeRow[]) => {
    if (gradebookData) {
      setGradebookData({ ...gradebookData, students: updatedStudents });
    }
  }, [gradebookData]);

  const handleSave = React.useCallback(async () => {
    if (!gradebookData || !isDirty) return;
    setIsSaving(true);
    try {
      await gradebookService.saveGradebook(gradebookData.assignment_id, gradebookData.students);
      setOriginalData(gradebookData.students.map((s) => ({ ...s, frequent_scores: [...s.frequent_scores] })));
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

  const handleExportConfirm = React.useCallback(async (scope: "class" | "all") => {
    // TODO: implement real Excel export when backend endpoint is ready
    toast.success(`Đang xuất Excel (${scope === "class" ? "lớp hiện tại" : "tất cả lớp"})...`);
  }, []);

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
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-black text-foreground tracking-tight">Sổ điểm bộ môn</h1>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <p className="text-xs text-muted-foreground font-medium">
            Quản lý điểm kiểm tra, bài kiểm tra và nhận xét theo môn học
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-muted-foreground whitespace-nowrap">Năm học:</label>
          <Select value={filters.academic_year} onValueChange={(v) => { if (v) handleFilterChange({ academic_year: v }); }} disabled={isLoadingAssignments}>
            <SelectTrigger className="w-[130px] rounded-sm h-8 text-xs font-semibold">
              <SelectValue placeholder="Niên khoá" />
            </SelectTrigger>
            <SelectContent>
              {assignments.length > 0 ? (
                [...new Set(assignments.map((a) => a.academic_year.name))].map((year) => (
                  <SelectItem key={year} value={year} className="text-xs">{year}</SelectItem>
                ))
              ) : null}
            </SelectContent>
          </Select>
        </div>
      </div>

      <FilterBar
        assignments={assignments}
        filters={filters}
        onFilterChange={handleFilterChange}
        isLoading={isLoadingAssignments}
        currentRealtimeSemester={isSubjectTeacher ? realtimeSemester : undefined}
        rightSlot={
          <ActionButtons
            isLoading={isLoadingAssignments}
            isDirty={isDirty}
            isSaving={isSaving}
            onSave={handleSave}
            onExport={handleExport}
            onImport={handleImport}
          />
        }
      />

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
            frequentScoreCount={gradebookData?.subject.frequent_score_count ?? 3}
            onGradesChange={handleGradesChange}
            isLoading={isLoadingGradebook}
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
                  <span className="font-semibold text-foreground font-mono">{endIdx}</span>
                  {" / "}
                  <span className="font-semibold text-foreground font-mono">{totalStudents}</span>
                  {" học sinh"}
                </span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(v) => { if (v) { setPageSize(Number(v)); setCurrentPage(1); } }}
                >
                  <SelectTrigger className="w-16 rounded-sm border-border bg-background hover:bg-secondary h-7 text-xs font-semibold focus:ring-1 focus:ring-ring/50 transition-all cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[5, 10, 20, 50].map((n) => (
                      <SelectItem key={n} value={String(n)} className="text-xs">{n}</SelectItem>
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
                      onClick={(e) => { e.preventDefault(); if (safePage > 1) setCurrentPage(safePage - 1); }}
                      className={cn(
                        "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                        safePage === 1 ? "pointer-events-none opacity-40" : ""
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
                          onClick={(e) => { e.preventDefault(); setCurrentPage(page as number); }}
                          className={cn(
                            "rounded-sm w-8 h-8 text-xs font-bold font-mono border active:scale-[0.95] transition-all cursor-pointer",
                            page === safePage
                              ? "bg-primary text-primary-foreground border-primary font-bold"
                              : "border-border bg-card hover:bg-secondary text-foreground"
                          )}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  )}
                  <PaginationItem>
                    <PaginationNext
                      text="Sau"
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (safePage < totalPages) setCurrentPage(safePage + 1); }}
                      className={cn(
                        "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                        safePage === totalPages ? "pointer-events-none opacity-40" : ""
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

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
      />
    </div>
  );
}
