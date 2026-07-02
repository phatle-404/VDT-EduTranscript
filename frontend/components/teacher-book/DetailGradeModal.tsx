"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle,
  XCircle,
  Clock,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Send,
  ShieldCheck,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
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
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { studentMonitoringService } from "@/services/student-monitoring";
import { Semester, getSemesterNameLabel } from "@/enums/semester";
import { DisputeStatus } from "@/enums/dispute-status";
import { EvaluationType } from "@/enums/evaluation-type";
import {
  StudentTermDetailResponse,
  DetailSubjectGrade,
} from "@/types/student-monitoring";

interface DetailGradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: number | null;
  term: Semester | null;
  onUpdate: () => void;
}

export function DetailGradeModal({
  open,
  onOpenChange,
  studentId,
  term,
  onUpdate,
}: DetailGradeModalProps) {
  const [loading, setLoading] = React.useState(false);
  const [detailData, setDetailData] =
    React.useState<StudentTermDetailResponse | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"TBM" | "DATE" | null>(null);
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");

  // Dispute Form State
  const [disputeSubject, setDisputeSubject] =
    React.useState<DetailSubjectGrade | null>(null);
  const [disputeReason, setDisputeReason] = React.useState("");
  const [isSubmittingDispute, setIsSubmittingDispute] = React.useState(false);

  // Pagination for subjects table
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState<number>(5);

  const getSemesterKey = (
    t: Semester | string | null,
  ): "semester_1" | "semester_2" => {
    return t === Semester.SEMESTER_2 ? "semester_2" : "semester_1";
  };

  const fetchDetail = React.useCallback(async () => {
    if (!studentId || !term) return;
    Promise.resolve().then(() => setLoading(true));
    try {
      const data = await studentMonitoringService.getStudentTermDetail(
        studentId,
        term,
      );
      setDetailData(data);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(
        axiosError?.response?.data?.message || "Không thể tải chi tiết điểm",
      );
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  }, [studentId, term, onOpenChange]);

  React.useEffect(() => {
    if (open && studentId && term) {
      Promise.resolve().then(() => {
        fetchDetail();
      });
    } else {
      Promise.resolve().then(() => {
        setDetailData(null);
        setSearchQuery("");
        setDisputeSubject(null);
        setDisputeReason("");
      });
    }
  }, [open, studentId, term, fetchDetail]);

  if (!studentId || !term) return null;

  const formatRemarkValue = (val: number | string | null | undefined) => {
    if (val === null || val === undefined || val === "") return "—";
    if (typeof val === "number") {
      return val === 1 ? "Đ" : "CĐ";
    }
    return val === "PASS" || val === "Đạt" ? "Đ" : "CĐ";
  };

  const termLabel = term ? getSemesterNameLabel(term) : "—";
  const isTermVerified = detailData?.is_verified ?? false;

  // Handles sorting
  const handleSort = (type: "TBM" | "DATE") => {
    if (sortBy === type) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(type);
      setSortDir("desc");
    }
  };

  // Filter & Sort subjects
  const subjectsList = detailData?.subjects || [];
  const maxFrequentCount = Math.max(
    0,
    ...subjectsList.map((s) => {
      const detail = s[getSemesterKey(term)];
      return detail.frequent.length;
    }),
  );
  const filteredSubjects = subjectsList
    .filter(
      (s: DetailSubjectGrade) =>
        s.subject_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.subject_code.toLowerCase().includes(searchQuery.toLowerCase()),
    )
    .sort((a: DetailSubjectGrade, b: DetailSubjectGrade) => {
      if (!sortBy) return 0;

      const detailsA = a[getSemesterKey(term)];
      const detailsB = b[getSemesterKey(term)];

      if (sortBy === "TBM") {
        const valA =
          typeof detailsA.average_score === "number"
            ? detailsA.average_score
            : detailsA.average_score === "PASS" ||
                detailsA.average_score === "Đạt"
              ? 1
              : 0;
        const valB =
          typeof detailsB.average_score === "number"
            ? detailsB.average_score
            : detailsB.average_score === "PASS" ||
                detailsB.average_score === "Đạt"
              ? 1
              : 0;
        return sortDir === "asc" ? valA - valB : valB - valA;
      } else {
        // Date sort
        const dateA = new Date(detailsA.updated_at).getTime() || 0;
        const dateB = new Date(detailsB.updated_at).getTime() || 0;
        return sortDir === "asc" ? dateA - dateB : dateB - dateA;
      }
    });

  // Paginated subjects
  const totalPages = Math.ceil(filteredSubjects.length / pageSize);
  const paginatedSubjects = filteredSubjects.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  // Submit dispute request
  const handleSubmitDispute = async () => {
    if (!disputeSubject || !disputeReason.trim()) {
      toast.error("Vui lòng điền lý do khiếu nại");
      return;
    }

    setIsSubmittingDispute(true);
    try {
      const subjectDetail = disputeSubject[getSemesterKey(term)];
      await studentMonitoringService.createDispute({
        student_grade_id: subjectDetail.student_grade_id!,
        dispute_reason: disputeReason,
      });

      toast.success(
        `Đã gửi khiếu nại môn ${disputeSubject.subject_name} thành công!`,
      );

      // Reset form states
      setDisputeSubject(null);
      setDisputeReason("");

      // Refresh data
      fetchDetail();
      onUpdate();
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(
        axiosError?.response?.data?.message || "Gửi khiếu nại thất bại",
      );
    } finally {
      setIsSubmittingDispute(false);
    }
  };

  // Verify all grades for this semester/term
  const handleVerifyAll = async () => {
    try {
      await studentMonitoringService.verifyTerm({
        student_id: studentId,
        term,
      });
      toast.success(
        `Đã xác nhận phê duyệt kết quả học tập kỳ ${termLabel} thành công!`,
      );
      onUpdate();
      onOpenChange(false);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(
        axiosError?.response?.data?.message || "Xác nhận phê duyệt thất bại",
      );
    }
  };

  const getDisputeStatusDisplay = (status: DisputeStatus | null) => {
    switch (status) {
      case DisputeStatus.PENDING:
        return (
          <Badge className="bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[10px] flex items-center gap-1 font-semibold whitespace-nowrap">
            <Clock className="h-3 w-3 animate-pulse" />
            Đang xử lý
          </Badge>
        );
      case DisputeStatus.RESOLVED:
        return (
          <Badge className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] flex items-center gap-1 font-semibold whitespace-nowrap">
            <CheckCircle className="h-3 w-3" />
            Đã sửa
          </Badge>
        );
      case DisputeStatus.REJECTED:
        return (
          <Badge className="bg-destructive/10 text-destructive border border-destructive/20 text-[10px] flex items-center gap-1 font-semibold whitespace-nowrap">
            <XCircle className="h-3 w-3" />
            Bác bỏ
          </Badge>
        );
      default:
        return null;
    }
  };

  const termKey = getSemesterKey(term);
  const hasPendingDispute = subjectsList.some(
    (s) => s[termKey]?.dispute_status === DisputeStatus.PENDING,
  );
  const hasUnsubmittedGradebook = subjectsList.some(
    (s) =>
      s[termKey]?.gradebook_status === "DRAFT" || !s[termKey]?.gradebook_status,
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[95vw] sm:max-w-5xl md:max-w-6xl p-6 bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground font-medium">
                Đang tải thông tin điểm chi tiết...
              </p>
            </div>
          ) : (
            <>
              <DialogHeader className="pb-4 border-b border-border flex flex-row items-center justify-between shrink-0">
                <div>
                  <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                    Chi tiết bảng điểm - {detailData?.full_name}
                    <span className="text-sm font-normal text-muted-foreground font-mono">
                      ({detailData?.student_code})
                    </span>
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-1">
                    Xem điểm chi tiết thành phần, gửi khiếu nại hoặc xác nhận
                    kết quả học tập kỳ **{termLabel}**
                  </DialogDescription>
                </div>
                {isTermVerified && (
                  <Badge className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 py-1 px-2.5 rounded-full flex items-center gap-1 text-[11px] font-semibold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Đã GVCN Xác nhận
                  </Badge>
                )}
              </DialogHeader>

              {/* Controls Bar inside Modal */}
              <div className="flex items-center gap-3 my-4 shrink-0">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Tìm môn học..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs"
                  />
                </div>
              </div>

              {/* Subjects Table */}
              <div className="flex-1 min-h-0 overflow-y-auto border border-border rounded-lg bg-card/40">
                <Table>
                  <TableHeader className="bg-muted/40 sticky top-0 z-10 border-b border-border">
                    <TableRow className="hover:bg-transparent">
                      <TableHead
                        rowSpan={2}
                        className="w-[80px] text-center text-xs font-bold text-foreground border-r border-border"
                      >
                        Mã môn
                      </TableHead>
                      <TableHead
                        rowSpan={2}
                        className="w-[140px] text-center text-xs font-bold text-foreground border-r border-border"
                      >
                        Tên môn học
                      </TableHead>
                      <TableHead
                        colSpan={maxFrequentCount}
                        className="text-center text-xs font-bold text-foreground border-r border-border"
                      >
                        Đánh giá thường xuyên
                      </TableHead>
                      <TableHead
                        rowSpan={2}
                        className="w-[80px] text-center text-xs font-bold text-foreground border-r border-border"
                      >
                        Giữa kỳ
                      </TableHead>
                      <TableHead
                        rowSpan={2}
                        className="w-[80px] text-center text-xs font-bold text-foreground border-r border-border"
                      >
                        Cuối kỳ
                      </TableHead>
                      <TableHead
                        rowSpan={2}
                        className="w-[80px] text-center text-xs font-bold text-foreground border-r border-border cursor-pointer hover:bg-muted/50 transition-colors select-none"
                        onClick={() => handleSort("TBM")}
                      >
                        <div className="flex items-center justify-center gap-1">
                          TBM
                          {sortBy === "TBM" ? (
                            sortDir === "asc" ? (
                              <ArrowUp className="h-3 w-3 text-primary" />
                            ) : (
                              <ArrowDown className="h-3 w-3 text-primary" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 text-muted-foreground/60" />
                          )}
                        </div>
                      </TableHead>
                      <TableHead
                        rowSpan={2}
                        className="w-[140px] text-center text-xs font-bold text-foreground border-r border-border cursor-pointer hover:bg-muted/50 transition-colors select-none"
                        onClick={() => handleSort("DATE")}
                      >
                        <div className="flex items-center justify-center gap-1">
                          Cập nhật
                          {sortBy === "DATE" ? (
                            sortDir === "asc" ? (
                              <ArrowUp className="h-3 w-3 text-primary" />
                            ) : (
                              <ArrowDown className="h-3 w-3 text-primary" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 text-muted-foreground/60" />
                          )}
                        </div>
                      </TableHead>
                      <TableHead
                        rowSpan={2}
                        className="w-[120px] text-center text-xs font-bold text-foreground"
                      >
                        Hành động
                      </TableHead>
                    </TableRow>
                    <TableRow className="hover:bg-transparent bg-muted/20">
                      {Array.from({ length: maxFrequentCount }).map((_, i) => (
                        <TableHead
                          key={i}
                          className="w-[60px] text-center text-[10px] font-bold text-muted-foreground border-r border-border py-1.5"
                        >
                          {i + 1}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedSubjects.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={3 + maxFrequentCount}
                          className="text-center py-8 text-xs text-muted-foreground font-medium"
                        >
                          Không tìm thấy môn học nào phù hợp
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedSubjects.map((s: DetailSubjectGrade) => {
                        const detail = s[getSemesterKey(term)];
                        const hasDispute = detail.is_disputed;
                        const status =
                          detail.dispute_status as DisputeStatus | null;
                        const isRemark =
                          s.evaluation_type === EvaluationType.REMARK;

                        return (
                          <TableRow
                            key={s.subject_code}
                            className="hover:bg-muted/10 transition-colors"
                          >
                            <TableCell className="w-[80px] text-center text-xs font-semibold font-mono text-muted-foreground border-r border-border">
                              {s.subject_code}
                            </TableCell>
                            <TableCell className="w-[140px] text-center text-xs font-bold text-foreground border-r border-border">
                              {s.subject_name}
                            </TableCell>

                            {/* Frequent score columns — dynamic */}
                            {Array.from({ length: maxFrequentCount }).map(
                              (_, j) => {
                                const isAvailable = j < detail.frequent.length;
                                if (!isAvailable) {
                                  return (
                                    <TableCell
                                      key={j}
                                      className="w-[60px] text-center text-[10px] text-muted-foreground/30 bg-muted/20 select-none cursor-not-allowed border-r border-border"
                                      title="Môn này không có thêm cột điểm thường xuyên"
                                    >
                                      —
                                    </TableCell>
                                  );
                                }
                                const score = detail.frequent[j];
                                return (
                                  <TableCell
                                    key={j}
                                    className="w-[60px] text-center text-xs font-semibold text-foreground border-r border-border"
                                  >
                                    {isRemark
                                      ? formatRemarkValue(score)
                                      : score !== undefined && score !== null
                                        ? typeof score === "number"
                                          ? score.toFixed(1)
                                          : score
                                        : "—"}
                                  </TableCell>
                                );
                              },
                            )}

                            {/* Midterm score */}
                            <TableCell className="w-[80px] text-center text-xs font-semibold text-foreground border-r border-border">
                              {isRemark
                                ? formatRemarkValue(detail.midterm)
                                : detail.midterm !== null
                                  ? typeof detail.midterm === "number"
                                    ? detail.midterm.toFixed(1)
                                    : detail.midterm
                                  : "—"}
                            </TableCell>

                            {/* Final score */}
                            <TableCell className="w-[80px] text-center text-xs font-semibold text-foreground border-r border-border">
                              {isRemark
                                ? formatRemarkValue(detail.final)
                                : detail.final !== null
                                  ? typeof detail.final === "number"
                                    ? detail.final.toFixed(1)
                                    : detail.final
                                  : "—"}
                            </TableCell>

                            {/* TBM score */}
                            <TableCell className="w-[80px] text-center text-xs border-r border-border">
                              {isRemark ? (
                                <Badge
                                  className={
                                    detail.average_score === "PASS" ||
                                    detail.average_score === "Đạt"
                                      ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold"
                                      : "bg-destructive/10 text-destructive border border-destructive/20 font-bold"
                                  }
                                >
                                  {formatRemarkValue(detail.average_score)}
                                </Badge>
                              ) : (
                                <span
                                  className={cn(
                                    "font-bold",
                                    typeof detail.average_score === "number"
                                      ? detail.average_score >= 8.0
                                        ? "text-emerald-500"
                                        : detail.average_score >= 6.5
                                          ? "text-primary text-opacity-80"
                                          : detail.average_score >= 5.0
                                            ? "text-amber-500"
                                            : "text-destructive"
                                      : "text-destructive",
                                  )}
                                >
                                  {detail.average_score !== null
                                    ? typeof detail.average_score === "number"
                                      ? detail.average_score.toFixed(1)
                                      : detail.average_score
                                    : "—"}
                                </span>
                              )}
                            </TableCell>

                            <TableCell className="w-[140px] text-center text-[10px] text-muted-foreground border-r border-border font-mono whitespace-nowrap">
                              {detail.updated_at
                                ? new Date(detail.updated_at).toLocaleString(
                                    "vi-VN",
                                    {
                                      year: "numeric",
                                      month: "2-digit",
                                      day: "2-digit",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    },
                                  )
                                : "—"}
                            </TableCell>
                            <TableCell className="w-[120px] text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {hasDispute ? (
                                  <div className="flex items-center gap-1">
                                    {getDisputeStatusDisplay(status)}
                                  </div>
                                ) : (
                                  !isTermVerified &&
                                  (detail.gradebook_status === "PENDING" ||
                                  detail.gradebook_status === "APPROVED" ? (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => setDisputeSubject(s)}
                                      className="h-7 text-[10px] px-2.5 text-amber-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 border-amber-200 hover:border-amber-300 whitespace-nowrap"
                                    >
                                      Khiếu nại
                                    </Button>
                                  ) : (
                                    <Badge className="bg-secondary text-secondary-foreground border border-border text-[9px] font-normal py-0.5 px-1.5">
                                      Chưa nộp
                                    </Badge>
                                  ))
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* ── Pagination Footer ── */}
              <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20 rounded-b-lg shrink-0 flex-wrap gap-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                  <span>
                    Hiển thị{" "}
                    <span className="font-semibold text-foreground font-mono">
                      {filteredSubjects.length === 0
                        ? 0
                        : (currentPage - 1) * pageSize + 1}
                    </span>
                    {" – "}
                    <span className="font-semibold text-foreground font-mono">
                      {Math.min(
                        currentPage * pageSize,
                        filteredSubjects.length,
                      )}
                    </span>
                    {" / "}
                    <span className="font-semibold text-foreground font-mono">
                      {filteredSubjects.length}
                    </span>
                    {" môn học"}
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
                        <SelectItem
                          key={n}
                          value={String(n)}
                          className="text-xs"
                        >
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
                          if (currentPage > 1) setCurrentPage(currentPage - 1);
                        }}
                        className={cn(
                          "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                          currentPage === 1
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
                            isActive={page === currentPage}
                            onClick={(e) => {
                              e.preventDefault();
                              setCurrentPage(page);
                            }}
                            className={cn(
                              "rounded-sm w-8 h-8 text-xs font-bold font-mono border active:scale-[0.95] transition-all cursor-pointer",
                              page === currentPage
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
                          if (currentPage < totalPages)
                            setCurrentPage(currentPage + 1);
                        }}
                        className={cn(
                          "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                          currentPage === totalPages
                            ? "pointer-events-none opacity-40"
                            : "",
                        )}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>

              {/* Active disputes information bar */}
              {subjectsList.some(
                (s: DetailSubjectGrade) => s[getSemesterKey(term)].is_disputed,
              ) && (
                <div className="mt-4 p-3 bg-amber-500/5 border border-amber-500/10 rounded-lg space-y-1.5 shrink-0">
                  <div className="text-[11px] font-bold text-amber-500 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Thông tin phản hồi khiếu nại môn học
                  </div>
                  {subjectsList
                    .filter(
                      (s: DetailSubjectGrade) =>
                        s[getSemesterKey(term)].is_disputed,
                    )
                    .map((s: DetailSubjectGrade) => (
                      <div
                        key={s.subject_code}
                        className="text-[10px] text-muted-foreground leading-relaxed pl-4 border-l border-amber-300"
                      >
                        <span className="font-bold text-foreground">
                          {s.subject_name}
                        </span>
                        : {s[getSemesterKey(term)].dispute_reason}
                        {s[getSemesterKey(term)].dispute_reply && (
                          <div className="text-emerald-500 font-semibold mt-0.5">
                            {s[getSemesterKey(term)].dispute_reply}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}

              <DialogFooter className="mt-6 pt-4 border-t border-border flex items-center justify-between gap-3 shrink-0 flex-wrap">
                <div className="flex flex-col items-start gap-1">
                  {hasUnsubmittedGradebook && (
                    <span className="text-[10px] text-destructive font-medium flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Chưa thể phê duyệt: Vẫn còn môn học chưa được Giáo viên bộ
                      môn nộp điểm.
                    </span>
                  )}
                  {hasPendingDispute && (
                    <span className="text-[10px] text-amber-500 font-medium flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 animate-pulse" />
                      Chưa thể phê duyệt: Có khiếu nại đang chờ xử lý.
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onOpenChange(false)}
                    className="text-xs"
                  >
                    Đóng hộp thoại
                  </Button>
                  {!isTermVerified && (
                    <Button
                      onClick={handleVerifyAll}
                      disabled={hasPendingDispute || hasUnsubmittedGradebook}
                      className="bg-emerald-500 hover:bg-emerald-600 text-white gap-1.5 text-xs h-9"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Xác nhận phê duyệt kết quả học kỳ
                    </Button>
                  )}
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* DISPUTE CREATION DIALOG (NESTED) */}
      <Dialog
        open={disputeSubject !== null}
        onOpenChange={(open) => {
          if (!open) setDisputeSubject(null);
        }}
      >
        <DialogContent className="max-w-md bg-card border border-border rounded-xl shadow-2xl p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Tạo khiếu nại điểm môn {disputeSubject?.subject_name}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Nhập lý do khiếu nại để gửi yêu cầu đính chính tới Giáo viên bộ
              môn.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-foreground uppercase tracking-wide">
                Môn học
              </label>
              <Input
                value={
                  disputeSubject
                    ? `${disputeSubject.subject_name} (${disputeSubject.subject_code})`
                    : ""
                }
                disabled
                className="bg-muted text-xs h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-foreground uppercase tracking-wide">
                Lý do khiếu nại *
              </label>
              <Textarea
                placeholder="Ví dụ: Điểm kiểm tra giữa kỳ nhập nhầm 6.0 thay vì 8.5."
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="text-xs min-h-[90px]"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDisputeSubject(null)}
              disabled={isSubmittingDispute}
            >
              Hủy
            </Button>
            <Button
              onClick={handleSubmitDispute}
              disabled={isSubmittingDispute || !disputeReason.trim()}
              className="bg-amber-500 hover:bg-amber-600 text-white gap-1.5 h-9 text-xs"
            >
              {isSubmittingDispute ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Gửi yêu cầu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
