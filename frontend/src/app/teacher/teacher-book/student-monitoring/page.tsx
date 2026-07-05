"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  RefreshCw,
  Download,
  ShieldCheck,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { studentMonitoringService } from "@/services/student-monitoring";
import {
  StudentMonitoringRow,
  MonitoringSubject,
} from "@/types/student-monitoring";
import { Semester } from "@/enums/semester";
import { homeroomClassService } from "@/services";
import { AcademicRank, getAcademicRankLabel } from "@/enums/academic-rank";
import { DetailGradeModal } from "@/components/teacher-book/DetailGradeModal";
import { TermFilter } from "@/types/student-monitoring";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

// Remove hardcoded SUBJECT_LIST in favor of dynamic state

export default function StudentMonitoringPage() {
  const [data, setData] = React.useState<StudentMonitoringRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeTab, setActiveTab] = React.useState("ALL");
  const [termFilter, setTermFilter] = React.useState<TermFilter>("YEARLY");
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [sortField, setSortField] = React.useState<"gpa" | null>(null);
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");

  const [tabCounts, setTabCounts] = React.useState({
    all: 0,
    excellent: 0,
    good: 0,
    fair: 0,
    pass: 0,
    fail: 0,
    incomplete: 0,
  });
  const [totalItems, setTotalItems] = React.useState(0);

  // Dynamic Subjects Configuration
  const [subjects, setSubjects] = React.useState<MonitoringSubject[]>([]);
  const [configLoaded, setConfigLoaded] = React.useState(false);

  // Modal State
  const [selectedStudentId, setSelectedStudentId] = React.useState<
    number | null
  >(null);
  const [selectedTerm, setSelectedTerm] = React.useState<Semester | null>(null);
  const [isDetailOpen, setIsDetailOpen] = React.useState(false);

  // Export Dialog State
  const [isExportDialogOpen, setIsExportDialogOpen] = React.useState(false);
  const [exportTerm, setExportTerm] = React.useState<
    "SEMESTER_1" | "SEMESTER_2" | "ALL"
  >("ALL");
  const [exportIncludeSubjects, setExportIncludeSubjects] =
    React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);

  // Load configuration on mount
  React.useEffect(() => {
    let isMounted = true;
    const loadConfig = async () => {
      try {
        const classData = await homeroomClassService.getHomeroomClass();
        if (isMounted) {
          const subjectsData =
            await studentMonitoringService.getMonitoringSubjects(
              classData.class_id,
            );
          setSubjects(subjectsData);
          setConfigLoaded(true);
        }
      } catch (err: unknown) {
        console.error("Failed to load page config:", err);
        toast.error("Không thể tải cấu hình lớp học");
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    loadConfig();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch monitoring data
  const fetchData = React.useCallback(
    async (showLoading = true) => {
      if (showLoading) {
        Promise.resolve().then(() => setLoading(true));
      }
      try {
        const res = await studentMonitoringService.getMonitoringGrid({
          page_no: currentPage,
          page_size: pageSize,
          search: searchQuery || undefined,
          tab: activeTab === "ALL" ? undefined : activeTab,
          term: termFilter,
          sort_by: sortField || undefined,
          sort_dir: sortField ? sortDir : undefined,
        });

        setData(res.students);
        setTotalItems(res.total);
        setTabCounts(res.tab_counts);
      } catch (err: unknown) {
        const axiosError = err as {
          response?: { data?: { message?: string } };
        };
        toast.error(
          axiosError?.response?.data?.message ||
            "Không thể tải danh sách học sinh",
        );
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [
      currentPage,
      pageSize,
      searchQuery,
      activeTab,
      termFilter,
      sortField,
      sortDir,
    ],
  );

  // Initial fetch and dependency trigger
  React.useEffect(() => {
    if (configLoaded) {
      Promise.resolve().then(() => {
        fetchData();
      });
    }
  }, [fetchData, configLoaded]);

  // Sync / Reload data
  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await fetchData(false);
      toast.success("Đồng bộ điểm thành công từ hệ thống giáo viên bộ môn!");
    } finally {
      setIsSyncing(false);
    }
  };

  // Trigger Detail Modal
  const openDetail = (studentId: number, term: Semester) => {
    setSelectedStudentId(studentId);
    setSelectedTerm(term);
    setIsDetailOpen(true);
  };

  // Handle Export Excel
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const { blob, filename } =
        await studentMonitoringService.exportMonitoringExcel(
          exportTerm,
          exportIncludeSubjects,
        );
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;

      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Xuất file Excel thành công!");
      setIsExportDialogOpen(false);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(
        axiosError?.response?.data?.message || "Xuất file Excel thất bại",
      );
    } finally {
      setIsExporting(false);
    }
  };

  // Pagination calculation
  const totalPages = Math.ceil(totalItems / pageSize);
  const safeCurrentPage = Math.min(currentPage, totalPages || 1);
  const startIdx = totalItems > 0 ? (safeCurrentPage - 1) * pageSize + 1 : 0;
  const endIdx = Math.min(safeCurrentPage * pageSize, totalItems);

  const getSubjectScore = (
    student: StudentMonitoringRow,
    subCode: string,
    termKey: "semester_1" | "semester_2" | "yearly",
  ) => {
    const sub = student.subjects.find((s) => s.subject_code === subCode);
    if (!sub) return null;
    const detail = sub[termKey];
    return detail?.average_score ?? null;
  };

  const getScoreColor = (val: number | string | null | undefined) => {
    if (val === null || val === undefined || val === "")
      return "text-muted-foreground";
    if (val === "PASS" || val === "Đạt") return "text-emerald-500 font-bold";
    if (val === "FAIL" || val === "Chưa đạt")
      return "text-destructive font-bold";

    const score = Number(val);
    if (score >= 8.0) return "text-emerald-500 font-semibold";
    if (score >= 6.5) return "text-primary font-semibold";
    if (score >= 5.0) return "text-amber-500 font-semibold";
    return "text-destructive font-semibold";
  };

  const tabs = [
    { key: "ALL", label: "Tất cả", count: tabCounts.all },
    {
      key: AcademicRank.EXCELLENT,
      label: getAcademicRankLabel(AcademicRank.EXCELLENT),
      count: tabCounts.excellent,
    },
    {
      key: AcademicRank.GOOD,
      label: getAcademicRankLabel(AcademicRank.GOOD),
      count: tabCounts.good,
    },
    {
      key: AcademicRank.FAIR,
      label: getAcademicRankLabel(AcademicRank.FAIR),
      count: tabCounts.fair,
    },
    {
      key: AcademicRank.PASS,
      label: getAcademicRankLabel(AcademicRank.PASS),
      count: tabCounts.pass,
    },
    {
      key: AcademicRank.FAIL,
      label: getAcademicRankLabel(AcademicRank.FAIL),
      count: tabCounts.fail,
    },
    { key: "INCOMPLETE", label: "Chưa đầy đủ", count: tabCounts.incomplete },
  ];

  return (
    <div className="space-y-6">
      {/* ── Control Bar ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-card border border-border rounded-xl shadow-sm">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên, mã học sinh..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-9 h-10 text-xs"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <Button
            variant="outline"
            onClick={handleSync}
            disabled={isSyncing || loading}
            className="h-10 text-xs gap-1.5 cursor-pointer font-semibold border-primary/20 text-primary hover:bg-primary/5"
          >
            <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
            Đồng bộ từ hệ thống
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsExportDialogOpen(true)}
            disabled={loading}
            className="h-10 text-xs gap-1.5 cursor-pointer font-semibold"
          >
            <Download className="h-4 w-4" />
            Xuất Excel
          </Button>
        </div>
      </div>

      {/* ── Tabs xếp loại ─────────────────────────────────────── */}
      <div className="border-b border-border bg-secondary/15 px-4 flex flex-wrap gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key);
              setCurrentPage(1);
            }}
            className={cn(
              "px-4 py-3 text-xs font-bold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
              activeTab === tab.key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[9px] font-bold font-mono transition-colors",
                  activeTab === tab.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Term filter ──────────────────────────────────────────── */}
      <div className="flex items-center gap-2 px-4 py-2 bg-muted/20 border-b border-border">
        <span className="text-xs font-semibold text-muted-foreground">Kỳ:</span>
        <Select
          value={termFilter}
          onValueChange={(v) => {
            setTermFilter(v as TermFilter);
            setActiveTab("ALL");
            setCurrentPage(1);
          }}
        >
          <SelectTrigger className="h-8 w-[140px] text-xs font-semibold">
            <SelectValue>
              {termFilter === "YEARLY"
                ? "Cả năm"
                : termFilter === "SEMESTER_1"
                  ? "Học kỳ I"
                  : "Học kỳ II"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="YEARLY">Cả năm</SelectItem>
            <SelectItem value="SEMESTER_1">Học kỳ I</SelectItem>
            <SelectItem value="SEMESTER_2">Học kỳ II</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ── Bảng tổng hợp rowspan ───────────────────────────────── */}
      <div className="border border-border rounded-xl overflow-hidden bg-card shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground font-medium">
                Đang tải bảng theo dõi học sinh...
              </p>
            </div>
          ) : (
            <Table className="border-collapse">
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead
                    rowSpan={2}
                    className="w-[50px] text-center text-xs font-bold text-foreground border-r border-border"
                  >
                    STT
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[180px] text-center text-xs font-bold text-foreground border-r border-border"
                  >
                    Họ và tên
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[100px] text-center text-xs font-bold text-foreground border-r border-border"
                  >
                    Kỳ học
                  </TableHead>
                  <TableHead
                    colSpan={subjects.length}
                    className="text-center text-xs font-bold text-foreground border-r border-border"
                  >
                    Điểm TB môn học
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[110px] text-center text-xs font-bold text-foreground border-r border-border cursor-pointer hover:bg-muted/50 transition-colors select-none"
                    onClick={() => {
                      if (sortField === "gpa") {
                        setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
                      } else {
                        setSortField("gpa");
                        setSortDir("desc");
                      }
                    }}
                  >
                    <div className="flex items-center justify-center gap-1">
                      ĐTB các môn
                      {sortField === "gpa" ? (
                        sortDir === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-primary" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[100px] text-center text-xs font-bold text-foreground"
                  >
                    Xếp loại
                  </TableHead>
                </TableRow>
                <TableRow className="hover:bg-transparent">
                  {subjects.map((sub) => (
                    <TableHead
                      key={sub.subject_code}
                      title={sub.subject_name}
                      className="w-[70px] text-center text-[10px] leading-tight font-bold text-foreground border-r border-border p-1 whitespace-normal wrap-break-word"
                    >
                      <div className="flex flex-col justify-center items-center min-h-[32px] font-bold">
                        {sub.subject_name.split(" ").map((word, wIdx) => (
                          <span key={wIdx}>{word}</span>
                        ))}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={subjects.length + 5}
                      className="text-center py-12 text-sm text-muted-foreground font-medium"
                    >
                      Không tìm thấy học sinh nào phù hợp
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((student, idx) => {
                    const stt = (currentPage - 1) * pageSize + idx + 1;

                    return (
                      <React.Fragment key={student.student_id}>
                        {/* ── ROW:HK1 (always when YEARLY, or only row when SEMESTER_1) ── */}
                        {(termFilter === "YEARLY" ||
                          termFilter === "SEMESTER_1") && (
                          <TableRow className="hover:bg-muted/5 transition-colors border-t border-border">
                            {termFilter === "YEARLY" && (
                              <>
                                <TableCell
                                  rowSpan={3}
                                  className="text-center font-bold text-xs text-muted-foreground border-r border-border"
                                >
                                  {stt}
                                </TableCell>
                                <TableCell
                                  rowSpan={3}
                                  className="border-r border-border"
                                >
                                  <div className="space-y-0.5">
                                    <div className="font-bold text-xs text-foreground leading-tight">
                                      {student.full_name}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground font-mono font-medium">
                                      {student.student_code}
                                    </div>
                                  </div>
                                </TableCell>
                              </>
                            )}
                            {termFilter !== "YEARLY" && (
                              <>
                                <TableCell
                                  rowSpan={1}
                                  className="text-center font-bold text-xs text-muted-foreground border-r border-border"
                                >
                                  {stt}
                                </TableCell>
                                <TableCell
                                  rowSpan={1}
                                  className="border-r border-border"
                                >
                                  <div className="space-y-0.5">
                                    <div className="font-bold text-xs text-foreground leading-tight">
                                      {student.full_name}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground font-mono font-medium">
                                      {student.student_code}
                                    </div>
                                  </div>
                                </TableCell>
                              </>
                            )}
                            <TableCell className="text-center border-r border-border p-2">
                              <button
                                onClick={() =>
                                  openDetail(
                                    student.student_id,
                                    Semester.SEMESTER_1,
                                  )
                                }
                                className="text-[11px] font-bold text-primary hover:underline hover:text-primary-hover flex items-center justify-center gap-1 mx-auto"
                              >
                                Học kỳ I
                                {student.is_verified_semester_1 && (
                                  <ShieldCheck className="h-3 w-3 text-emerald-500" />
                                )}
                              </button>
                            </TableCell>
                            {subjects.map((sub) => {
                              const val = getSubjectScore(
                                student,
                                sub.subject_code,
                                "semester_1",
                              );
                              return (
                                <TableCell
                                  key={sub.subject_code}
                                  className="text-center border-r border-border text-xs p-1"
                                >
                                  <span className={getScoreColor(val)}>
                                    {val !== null && val !== undefined
                                      ? typeof val === "number"
                                        ? val.toFixed(1)
                                        : val
                                      : "—"}
                                  </span>
                                </TableCell>
                              );
                            })}
                            <TableCell
                              className={cn(
                                "text-center border-r border-border text-xs font-bold",
                                getScoreColor(student.semester_1_gpa),
                              )}
                            >
                              {student.semester_1_gpa !== null &&
                              student.semester_1_gpa !== undefined
                                ? student.semester_1_gpa.toFixed(2)
                                : "—"}
                            </TableCell>
                            <TableCell className="text-center text-xs font-semibold">
                              {student.semester_1_rank || "—"}
                            </TableCell>
                          </TableRow>
                        )}

                        {/* ── ROW: HK2 (only when YEARLY or SEMESTER_2) ── */}
                        {(termFilter === "YEARLY" ||
                          termFilter === "SEMESTER_2") && (
                          <TableRow className="hover:bg-muted/5 transition-colors border-t border-border/50">
                            {termFilter === "YEARLY" ? (
                              <TableCell className="text-center border-r border-border p-2">
                                <button
                                  onClick={() =>
                                    openDetail(
                                      student.student_id,
                                      Semester.SEMESTER_2,
                                    )
                                  }
                                  className="text-[11px] font-bold text-primary hover:underline hover:text-primary-hover flex items-center justify-center gap-1 mx-auto"
                                >
                                  Học kỳ II
                                  {student.is_verified_semester_2 && (
                                    <ShieldCheck className="h-3 w-3 text-emerald-500" />
                                  )}
                                </button>
                              </TableCell>
                            ) : (
                              <>
                                <TableCell
                                  rowSpan={1}
                                  className="text-center font-bold text-xs text-muted-foreground border-r border-border"
                                >
                                  {stt}
                                </TableCell>
                                <TableCell
                                  rowSpan={1}
                                  className="border-r border-border"
                                >
                                  <div className="space-y-0.5">
                                    <div className="font-bold text-xs text-foreground leading-tight">
                                      {student.full_name}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground font-mono font-medium">
                                      {student.student_code}
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell className="text-center border-r border-border p-2">
                                  <button
                                    onClick={() =>
                                      openDetail(
                                        student.student_id,
                                        Semester.SEMESTER_2,
                                      )
                                    }
                                    className="text-[11px] font-bold text-primary hover:underline hover:text-primary-hover flex items-center justify-center gap-1 mx-auto"
                                  >
                                    Học kỳ II
                                    {student.is_verified_semester_2 && (
                                      <ShieldCheck className="h-3 w-3 text-emerald-500" />
                                    )}
                                  </button>
                                </TableCell>
                              </>
                            )}
                            {subjects.map((sub) => {
                              const val = getSubjectScore(
                                student,
                                sub.subject_code,
                                "semester_2",
                              );
                              return (
                                <TableCell
                                  key={sub.subject_code}
                                  className="text-center border-r border-border text-xs p-1"
                                >
                                  <span className={getScoreColor(val)}>
                                    {val !== null && val !== undefined
                                      ? typeof val === "number"
                                        ? val.toFixed(1)
                                        : val
                                      : "—"}
                                  </span>
                                </TableCell>
                              );
                            })}
                            <TableCell
                              className={cn(
                                "text-center border-r border-border text-xs font-bold",
                                getScoreColor(student.semester_2_gpa),
                              )}
                            >
                              {student.semester_2_gpa !== null &&
                              student.semester_2_gpa !== undefined
                                ? student.semester_2_gpa.toFixed(2)
                                : "—"}
                            </TableCell>
                            <TableCell className="text-center text-xs font-semibold">
                              {student.semester_2_rank || "—"}
                            </TableCell>
                          </TableRow>
                        )}

                        {/* ── ROW: Cả năm (only when YEARLY) ── */}
                        {termFilter === "YEARLY" && (
                          <TableRow className="hover:bg-muted/5 transition-colors border-t border-border/50 bg-muted/10">
                            <TableCell className="text-center border-r border-border p-2 font-bold text-[11px] bg-muted/20">
                              Cả năm
                            </TableCell>
                            {subjects.map((sub) => {
                              const val = getSubjectScore(
                                student,
                                sub.subject_code,
                                "yearly",
                              );
                              return (
                                <TableCell
                                  key={sub.subject_code}
                                  className="text-center border-r border-border text-xs font-bold p-1 bg-muted/10"
                                >
                                  <span className={getScoreColor(val)}>
                                    {val !== null && val !== undefined
                                      ? typeof val === "number"
                                        ? val.toFixed(1)
                                        : val
                                      : "—"}
                                  </span>
                                </TableCell>
                              );
                            })}
                            <TableCell
                              className={cn(
                                "text-center border-r border-border text-xs font-black bg-muted/20",
                                getScoreColor(student.yearly_gpa),
                              )}
                            >
                              {student.yearly_gpa !== null &&
                              student.yearly_gpa !== undefined
                                ? student.yearly_gpa.toFixed(2)
                                : "—"}
                            </TableCell>
                            <TableCell className="text-center text-xs font-bold bg-muted/20">
                              {student.yearly_rank || "—"}
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </div>

        {/* ── Pagination Footer ───────────────────────────────── */}
        {!loading && data.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3.5 border-t border-border bg-card flex-wrap gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
              <span>
                Hiển thị{" "}
                <span className="font-semibold text-foreground font-mono">
                  {startIdx}
                </span>
                {" – "}
                <span className="font-semibold text-foreground font-mono">
                  {endIdx}
                </span>
                {" / "}
                <span className="font-semibold text-foreground font-mono">
                  {totalItems}
                </span>
                {" học sinh"}
              </span>
              <Select
                value={String(pageSize)}
                onValueChange={(val) => {
                  if (val) {
                    setPageSize(Number(val));
                    setCurrentPage(1);
                  }
                }}
              >
                <SelectTrigger
                  className="w-16 rounded-sm border-border bg-background hover:bg-secondary h-7 text-xs font-semibold focus:ring-1 focus:ring-ring/50 transition-all cursor-pointer"
                  aria-label="Kích thước trang"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 10, 20, 50].map((n) => (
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
                      if (safeCurrentPage > 1)
                        setCurrentPage(safeCurrentPage - 1);
                    }}
                    className={cn(
                      "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                      safeCurrentPage === 1
                        ? "pointer-events-none opacity-40"
                        : "",
                    )}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }).map((_, i) => {
                  const page = i + 1;
                  return (
                    <PaginationItem key={page}>
                      <PaginationLink
                        href="#"
                        isActive={page === safeCurrentPage}
                        onClick={(e) => {
                          e.preventDefault();
                          setCurrentPage(page);
                        }}
                        className={cn(
                          "rounded-sm w-8 h-8 text-xs font-bold font-mono border active:scale-[0.95] transition-all cursor-pointer",
                          page === safeCurrentPage
                            ? "bg-primary text-primary-foreground border-primary font-bold"
                            : "border-border bg-card hover:bg-secondary text-foreground",
                        )}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}
                <PaginationItem>
                  <PaginationNext
                    text="Sau"
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (safeCurrentPage < totalPages)
                        setCurrentPage(safeCurrentPage + 1);
                    }}
                    className={cn(
                      "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                      safeCurrentPage === totalPages
                        ? "pointer-events-none opacity-40"
                        : "",
                    )}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      {/* ── Detail Term Modal ──────────────────────────────────── */}
      <DetailGradeModal
        key={
          selectedStudentId ? `${selectedStudentId}-${selectedTerm}` : "none"
        }
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        studentId={selectedStudentId}
        term={selectedTerm}
        onUpdate={fetchData}
      />

      {/* ── Dialog Export Excel Options ────────────────────────── */}
      <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
        <DialogContent className="max-w-md bg-card border border-border rounded-xl shadow-2xl p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Tùy chọn xuất file Excel
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Vui lòng chọn học kỳ và định dạng dữ liệu bạn muốn xuất.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-3">
            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-foreground uppercase tracking-wide">
                Học kỳ cần xuất *
              </Label>
              <Select
                value={exportTerm}
                onValueChange={(
                  val: "ALL" | "SEMESTER_1" | "SEMESTER_2" | null,
                ) => {
                  if (val) {
                    setExportTerm(val);
                    if (val === "ALL") {
                      setExportIncludeSubjects(false);
                    }
                  }
                }}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Chọn học kỳ">
                    {exportTerm === "ALL"
                      ? "Cả năm (Tổng hợp)"
                      : exportTerm === "SEMESTER_1"
                        ? "Học kỳ I"
                        : "Học kỳ II"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">
                    Cả năm (Tổng hợp)
                  </SelectItem>
                  <SelectItem value="SEMESTER_1" className="text-xs">
                    Học kỳ I
                  </SelectItem>
                  <SelectItem value="SEMESTER_2" className="text-xs">
                    Học kỳ II
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {exportTerm !== "ALL" && (
              <div className="flex items-center space-x-2 pt-2 border-t border-border/50">
                <Checkbox
                  id="include-subjects-checkbox"
                  checked={exportIncludeSubjects}
                  onCheckedChange={(checked) =>
                    setExportIncludeSubjects(!!checked)
                  }
                />
                <Label
                  htmlFor="include-subjects-checkbox"
                  className="text-xs font-semibold text-foreground cursor-pointer select-none"
                >
                  Xuất kèm các sheet chi tiết môn học (thành phần thường xuyên,
                  giữa kỳ, cuối kỳ)
                </Label>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 pt-2 border-t border-border/50">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExportDialogOpen(false)}
              disabled={isExporting}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              onClick={handleExport}
              disabled={isExporting}
              className="bg-primary hover:bg-primary-hover text-white gap-1.5 h-9 text-xs font-semibold"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Xuất báo cáo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
