"use client";

import * as React from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle, RefreshCw } from "lucide-react";
import { studentService } from "@/services";
import { homeroomClassService } from "@/services/homeroom-class";
import { GetStudentsResponse, StudentInClass } from "@/types";
import StudentDialog from "@/components/teacher-book/StudentDialog";
import { Ethnicity, getAllEthnicities } from "@/enums/ethnicity";
import { Gender } from "@/enums/gender";
import { ClassStudentStatus } from "@/enums/class-student-statuses";

import { EmptyClassState } from "@/components/teacher-book/EmptyClassState";
import { ActionMenuBar } from "@/components/teacher-book/ActionMenuBar";
import { StudentFilterBar } from "@/components/teacher-book/StudentFilterBar";
import { StatusTabs } from "@/components/teacher-book/StatusTabs";
import {
  StudentTable,
  PaginationFooter,
} from "@/components/teacher-book/StudentTable";
import { DeleteConfirmDialog } from "@/components/teacher-book/DeleteConfirmDialog";
import { ImportExcelDialog } from "@/components/teacher-book/ImportExcelDialog";

export default function ManageStudentPage() {
  const [apiData, setApiData] = React.useState<GetStudentsResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [selectedStudentIds, setSelectedStudentIds] = React.useState<number[]>(
    [],
  );

  const [fullNameQuery, setFullNameQuery] = React.useState("");
  const [debouncedFullName, setDebouncedFullName] = React.useState("");
  const [studentCodeQuery, setStudentCodeQuery] = React.useState("");
  const [debouncedStudentCode, setDebouncedStudentCode] = React.useState("");
  const [genderFilter, setGenderFilter] = React.useState("ALL");
  const [ethnicityFilter, setEthnicityFilter] = React.useState("ALL");
  const [ethnicitySearch, setEthnicitySearch] = React.useState("Tất cả");
  const [statusFilter, setStatusFilter] = React.useState<ClassStudentStatus>(
    ClassStudentStatus.ACTIVE,
  );

  const [pageSize, setPageSize] = React.useState(10);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [sortField, setSortField] = React.useState<
    "student_code" | "full_name"
  >("full_name");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("asc");

  const [importOpen, setImportOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const [studentDialogState, setStudentDialogState] = React.useState<{
    isOpen: boolean;
    mode: "add" | "view" | "edit";
    student?: StudentInClass;
  }>({ isOpen: false, mode: "add" });

  const filteredEthnicities = React.useMemo(() => {
    if (!ethnicitySearch || ethnicitySearch === "Tất cả") {
      return getAllEthnicities();
    }
    return getAllEthnicities().filter((eth) =>
      eth.label.toLowerCase().includes(ethnicitySearch.toLowerCase()),
    );
  }, [ethnicitySearch]);

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedFullName(fullNameQuery);
      setDebouncedStudentCode(studentCodeQuery);
      setCurrentPage(1);
    }, 450);
    return () => clearTimeout(handler);
  }, [fullNameQuery, studentCodeQuery]);

  const fetchStudents = React.useCallback(async () => {
    await Promise.resolve();
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const response = await studentService.getStudents({
        page_no: currentPage,
        page_size: pageSize,
        student_code: debouncedStudentCode || undefined,
        full_name: debouncedFullName || undefined,
        ethnicity:
          ethnicityFilter === "ALL"
            ? undefined
            : (ethnicityFilter as Ethnicity),
        gender: genderFilter === "ALL" ? undefined : (genderFilter as Gender),
        class_student_status: statusFilter,
        sort_by: sortField,
        sort_dir: sortDir,
      });
      setApiData(response);
    } catch (err: unknown) {
      console.error("Error fetching students list:", err);
      const errorWithResponse = err as {
        response?: { data?: { message?: string } };
      };
      const message =
        errorWithResponse.response?.data?.message ||
        "Không thể tải danh sách học sinh. Vui lòng thử lại sau.";
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [
    currentPage,
    pageSize,
    debouncedStudentCode,
    debouncedFullName,
    ethnicityFilter,
    genderFilter,
    statusFilter,
    sortField,
    sortDir,
  ]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const toggleSort = (field: "student_code" | "full_name") => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
    setCurrentPage(1);
  };

  const handleDownloadTemplate = async () => {
    const downloadToastId = toast.loading("Đang chuẩn bị file Excel mẫu...");
    try {
      const blob = await homeroomClassService.exportTemplate();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Mau_import_hoc_sinh_${apiData?.class_name || "template"}.xlsx`,
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Tải Excel mẫu thành công!", { id: downloadToastId });
    } catch (err) {
      console.error("Export template error:", err);
      toast.error("Không thể tải file mẫu. Vui lòng thử lại sau.", {
        id: downloadToastId,
      });
    }
  };

  const handleTabChange = (status: ClassStudentStatus) => {
    setStatusFilter(status);
    setCurrentPage(1);
    setSelectedStudentIds([]);
  };

  const studentsList = apiData?.students ?? [];
  const totalStudents = apiData?.total ?? 0;
  const totalPages = apiData?.total_pages ?? 1;
  const safePage = apiData?.page_no ?? 1;
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = startIdx + studentsList.length;

  const isClassEmpty =
    apiData !== null &&
    (apiData.count_active ?? 0) === 0 &&
    (apiData.count_transferred ?? 0) === 0 &&
    (apiData.count_withdrawn ?? 0) === 0 &&
    !debouncedFullName &&
    !debouncedStudentCode &&
    genderFilter === "ALL" &&
    ethnicityFilter === "ALL";

  const pageRange = React.useMemo((): (number | "ellipsis")[] => {
    if (totalPages <= 7)
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    const delta = 1;
    const range: (number | "ellipsis")[] = [];
    const rangeStart = Math.max(2, safePage - delta);
    const rangeEnd = Math.min(totalPages - 1, safePage + delta);
    range.push(1);
    if (rangeStart > 2) range.push("ellipsis");
    for (let i = rangeStart; i <= rangeEnd; i++) range.push(i);
    if (rangeEnd < totalPages - 1) range.push("ellipsis");
    range.push(totalPages);
    return range;
  }, [safePage, totalPages]);

  const isAllPageSelected =
    studentsList.length > 0 &&
    studentsList.every((s) => selectedStudentIds.includes(s.class_student_id));

  const toggleSelectStudent = (classStudentId: number) => {
    setSelectedStudentIds((prev) =>
      prev.includes(classStudentId)
        ? prev.filter((id) => id !== classStudentId)
        : [...prev, classStudentId],
    );
  };

  const toggleSelectAllPage = () => {
    const pageIds = studentsList.map((s) => s.class_student_id);
    if (isAllPageSelected) {
      setSelectedStudentIds((prev) =>
        prev.filter((id) => !pageIds.includes(id)),
      );
    } else {
      setSelectedStudentIds((prev) => {
        const newSelection = [...prev];
        pageIds.forEach((id) => {
          if (!newSelection.includes(id)) newSelection.push(id);
        });
        return newSelection;
      });
    }
  };

  const handleDeleteSelected = () => {
    setSelectedStudentIds([]);
    setDeleteOpen(false);
    toast.success("Đã gửi yêu cầu xoá học sinh ra khỏi lớp chủ nhiệm.");
  };

  const handleExportStudentData = () => {
    toast.success("Hệ thống đang xuất dữ liệu danh sách học sinh (.xlsx)...");
  };

  const handleImportComplete = () => {
    fetchStudents();
  };

  if (errorMsg && !isLoading) {
    return (
      <Card className="rounded-sm border border-destructive/20 bg-card shadow-none">
        <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-4">
          <div className="p-4 bg-destructive/10 text-destructive rounded-full">
            <XCircle className="h-10 w-10 animate-pulse" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">
              Đã xảy ra lỗi khi tải danh sách
            </h2>
            <p className="text-xs text-muted-foreground max-w-md">{errorMsg}</p>
          </div>
          <Button
            onClick={fetchStudents}
            className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Thử lại
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {isClassEmpty ? (
        <EmptyClassState
          onAddStudent={() =>
            setStudentDialogState({ isOpen: true, mode: "add" })
          }
          onImportExcel={() => setImportOpen(true)}
          onDownloadTemplate={handleDownloadTemplate}
        />
      ) : (
        <>
          <ActionMenuBar
            selectedCount={selectedStudentIds.length}
            onDelete={() => setDeleteOpen(true)}
            onAddStudent={() =>
              setStudentDialogState({ isOpen: true, mode: "add" })
            }
            onDownloadTemplate={handleDownloadTemplate}
            onImportExcel={() => setImportOpen(true)}
            onExportData={handleExportStudentData}
          />

          <Card className="rounded-sm border border-border bg-card shadow-none">
            <CardContent className="p-4 space-y-4">
              <StudentFilterBar
                fullNameQuery={fullNameQuery}
                studentCodeQuery={studentCodeQuery}
                genderFilter={genderFilter}
                ethnicityFilter={ethnicityFilter}
                ethnicitySearch={ethnicitySearch}
                filteredEthnicities={filteredEthnicities}
                onFullNameChange={setFullNameQuery}
                onStudentCodeChange={setStudentCodeQuery}
                onGenderChange={(val) => {
                  setGenderFilter(val);
                  setCurrentPage(1);
                }}
                onEthnicityChange={(val) => {
                  setEthnicityFilter(val);
                  setCurrentPage(1);
                }}
                onEthnicitySearchChange={setEthnicitySearch}
              />
            </CardContent>
          </Card>

          <Card className="rounded-sm border border-border bg-card shadow-none overflow-hidden animate-fade-in-up">
            <StatusTabs
              activeStatus={statusFilter}
              counts={{
                active: apiData?.count_active ?? 0,
                transferred: apiData?.count_transferred ?? 0,
                withdrawn: apiData?.count_withdrawn ?? 0,
              }}
              onStatusChange={handleTabChange}
            />

            <CardContent className="p-0">
              <StudentTable
                students={studentsList}
                isLoading={isLoading}
                selectedIds={selectedStudentIds}
                pageSize={pageSize}
                startIdx={startIdx}
                sortField={sortField}
                sortDir={sortDir}
                onSelectStudent={toggleSelectStudent}
                onSelectAll={toggleSelectAllPage}
                isAllSelected={isAllPageSelected}
                onSort={toggleSort}
              />

              {!isLoading && (
                <PaginationFooter
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalStudents={totalStudents}
                  startIdx={startIdx}
                  endIdx={endIdx}
                  pageSize={pageSize}
                  pageRange={pageRange}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                />
              )}
            </CardContent>
          </Card>
        </>
      )}

      <StudentDialog
        isOpen={studentDialogState.isOpen}
        onOpenChange={(open) =>
          setStudentDialogState((prev) => ({ ...prev, isOpen: open }))
        }
        mode={studentDialogState.mode}
        onModeChange={(mode) =>
          setStudentDialogState((prev) => ({ ...prev, mode }))
        }
        student={studentDialogState.student}
        onSuccess={fetchStudents}
      />

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        count={selectedStudentIds.length}
        onConfirm={handleDeleteSelected}
      />

      <ImportExcelDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImportComplete={handleImportComplete}
      />
    </div>
  );
}
