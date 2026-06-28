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
  MessageSquare,
  ArrowUpDown,
  Send,
  Eye,
  Camera,
  ShieldCheck,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { toast } from "sonner";
import { StudentMonitoringRow, SubjectGrades, ScoreDetail } from "@/app/teacher/teacher-book/student-monitoring/mock-monitoring-data";

interface DetailGradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: StudentMonitoringRow | null;
  term: "hk1" | "hk2" | null;
  onUpdateStudent: (updatedStudent: StudentMonitoringRow) => void;
}

export function DetailGradeModal({
  open,
  onOpenChange,
  student,
  term,
  onUpdateStudent,
}: DetailGradeModalProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"TBM" | "DATE" | null>(null);
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");
  
  // Dispute Form State
  const [disputeSubject, setDisputeSubject] = React.useState<SubjectGrades | null>(null);
  const [disputeReason, setDisputeReason] = React.useState("");
  const [disputeProof, setDisputeProof] = React.useState<string | null>(null);
  const [isSubmittingDispute, setIsSubmittingDispute] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);

  // Pagination for subjects table (e.g. 5 subjects per page as requested "Hiển thị 1-2 môn / ... môn (5 v) môn")
  const [currentPage, setCurrentPage] = React.useState(1);
  const pageSize = 5;

  React.useEffect(() => {
    // Reset page and query on open
    if (open) {
      setSearchQuery("");
      setCurrentPage(1);
      setSortBy(null);
    }
  }, [open]);

  if (!student || !term) return null;

  const termLabel = term === "hk1" ? "Học kỳ I" : "Học kỳ II";
  const isTermVerified = term === "hk1" ? student.is_verified_hk1 : student.is_verified_hk2;

  // Handles sorting
  const handleSort = (type: "TBM" | "DATE") => {
    if (sortBy === type) {
      setSortDir(prev => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(type);
      setSortDir("desc");
    }
  };

  // Helper: format component scores string
  const formatComponentScores = (detail: ScoreDetail, evalType: "SCORE" | "REMARK") => {
    if (evalType === "REMARK") {
      return detail.tbm === 1 ? "Đạt" : "Chưa đạt";
    }
    const parts = [];
    if (detail.frequent.length > 0) {
      parts.push(`Thường xuyên: ${detail.frequent.join(" | ")}`);
    }
    if (detail.midterm !== null) {
      parts.push(`Giữa kỳ: ${detail.midterm}`);
    }
    if (detail.final !== null) {
      parts.push(`Cuối kỳ: ${detail.final}`);
    }
    return parts.length > 0 ? parts.join(" • ") : "Chưa cập nhật";
  };

  // Filter & Sort subjects
  const filteredSubjects = student.subjects
    .filter(s => 
      s.subject_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.subject_code.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (!sortBy) return 0;
      
      const detailsA = a[term];
      const detailsB = b[term];
      
      if (sortBy === "TBM") {
        const valA = detailsA.tbm ?? -1;
        const valB = detailsB.tbm ?? -1;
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
    currentPage * pageSize
  );

  // Handle single subject verify
  const handleVerifySubject = (subjectCode: string) => {
    const updatedSubjects = student.subjects.map(s => {
      if (s.subject_code === subjectCode) {
        return {
          ...s,
          [term]: {
            ...s[term],
            is_disputed: false,
            dispute_status: undefined
          }
        };
      }
      return s;
    });

    onUpdateStudent({
      ...student,
      subjects: updatedSubjects
    });
    toast.success(`Đã xác nhận điểm môn ${subjects.find(s => s.subject_code === subjectCode)?.subject_name}`);
  };

  // Handle file select simulation
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      
      // Simulate file reading for preview image
      const reader = new FileReader();
      reader.onload = (event) => {
        setDisputeProof(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit dispute request
  const handleSubmitDispute = () => {
    if (!disputeSubject || !disputeReason.trim()) {
      toast.error("Vui lòng điền lý do khiếu nại");
      return;
    }

    setIsSubmittingDispute(true);

    // Simulate network latency
    setTimeout(() => {
      const updatedSubjects = student.subjects.map(s => {
        if (s.subject_code === disputeSubject.subject_code) {
          return {
            ...s,
            [term]: {
              ...s[term],
              is_disputed: true,
              dispute_status: "PENDING" as const,
              dispute_reason: disputeReason,
              dispute_proof: disputeProof || undefined
            }
          };
        }
        return s;
      });

      onUpdateStudent({
        ...student,
        subjects: updatedSubjects
      });

      toast.success(`Đã gửi khiếu nại môn ${disputeSubject.subject_name} tới Giáo viên bộ môn`);
      
      // Reset form states
      setDisputeSubject(null);
      setDisputeReason("");
      setDisputeProof(null);
      setSelectedFile(null);
      setIsSubmittingDispute(false);
      
      // Simulate GVBM resolving the dispute after 10 seconds (for demo UX)
      simulateGvbmResponse(student.student_id, disputeSubject.subject_code);
    }, 800);
  };

  // Simulate GVBM response (for demo and mock completeness)
  const simulateGvbmResponse = (studentId: number, subjectCode: string) => {
    setTimeout(() => {
      // Fetch latest state from localStorage
      const stored = localStorage.getItem("vdt_homeroom_monitoring_data");
      if (!stored) return;
      
      try {
        const rows = JSON.parse(stored) as StudentMonitoringRow[];
        const matchIdx = rows.findIndex(r => r.student_id === studentId);
        if (matchIdx === -1) return;
        
        const row = rows[matchIdx];
        const updatedSubjects = row.subjects.map(s => {
          if (s.subject_code === subjectCode) {
            const detail = s[term];
            if (detail.dispute_status === "PENDING") {
              // Increase midterm score by 1 point as a fix
              const oldMidterm = detail.midterm ?? 7.0;
              const newMidterm = Math.min(10, oldMidterm + 1.0);
              
              // Recalculate TBM
              let newTbm = detail.tbm;
              if (s.evaluation_type === "SCORE" && detail.midterm !== null && detail.final !== null) {
                const total = detail.frequent.reduce((sum, v) => sum + v, 0) + newMidterm * 2 + detail.final * 3;
                const count = detail.frequent.length + 5;
                newTbm = Math.round((total / count) * 10) / 10;
              }
              
              return {
                ...s,
                [term]: {
                  ...detail,
                  midterm: newMidterm,
                  tbm: newTbm,
                  is_disputed: true,
                  dispute_status: "RESOLVED" as const,
                  dispute_reply: `GVBM: Đồng ý cập nhật điểm giữa kì từ ${oldMidterm} lên ${newMidterm} sau khi đối chiếu ảnh bài thi.`
                }
              };
            }
          }
          return s;
        });

        const updatedRow = { ...row, subjects: updatedSubjects };
        rows[matchIdx] = updatedRow;
        localStorage.setItem("vdt_homeroom_monitoring_data", JSON.stringify(rows));
        
        // Notify user if modal is still active or in page context
        toast.info(`Giáo viên bộ môn đã xử lý khiếu nại môn ${subjects.find(s => s.subject_code === subjectCode)?.subject_name} của học sinh ${row.full_name}`);
        
        // Notify the parent view by executing callback
        onUpdateStudent(updatedRow);
      } catch (e) {
        console.error(e);
      }
    }, 8000);
  };

  // Verify all grades for this semester/term
  const handleVerifyAll = () => {
    const isTerm1 = term === "hk1";
    onUpdateStudent({
      ...student,
      is_verified_hk1: isTerm1 ? true : student.is_verified_hk1,
      is_verified_hk2: !isTerm1 ? true : student.is_verified_hk2,
    });
    toast.success(`Đã xác nhận phê duyệt toàn bộ điểm ${termLabel} của học sinh ${student.full_name}`);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl bg-card border border-border rounded-xl shadow-2xl p-6 overflow-hidden">
          <DialogHeader className="pb-4 border-b border-border flex flex-row items-center justify-between">
            <div>
              <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                Chi tiết bảng điểm - {student.full_name}
                <span className="text-sm font-normal text-muted-foreground">({student.student_code})</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-1">
                Xem điểm chi tiết thành phần, gửi khiếu nại hoặc xác nhận kết quả học tập kỳ **{termLabel}**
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
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 my-4">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Tìm môn học..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
            <div className="text-[11px] text-muted-foreground font-medium">
              Hiển thị {paginatedSubjects.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} - {Math.min(currentPage * pageSize, filteredSubjects.length)} trong tổng số {filteredSubjects.length} môn học
            </div>
          </div>

          {/* Subjects Table */}
          <div className="border border-border rounded-lg overflow-hidden bg-card/40">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[110px] text-xs font-bold text-foreground">Mã môn</TableHead>
                  <TableHead className="text-xs font-bold text-foreground">Tên môn học</TableHead>
                  <TableHead className="w-[320px] text-xs font-bold text-foreground">Điểm thành phần</TableHead>
                  <TableHead 
                    className="w-[100px] text-xs font-bold text-foreground cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort("TBM")}
                  >
                    <div className="flex items-center gap-1">
                      TBM
                      <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="w-[130px] text-xs font-bold text-foreground cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort("DATE")}
                  >
                    <div className="flex items-center gap-1">
                      Cập nhật
                      <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
                    </div>
                  </TableHead>
                  <TableHead className="w-[130px] text-right text-xs font-bold text-foreground">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedSubjects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground font-medium">
                      Không tìm thấy môn học nào phù hợp
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedSubjects.map(s => {
                    const detail = s[term];
                    const hasDispute = detail.is_disputed;
                    const status = detail.dispute_status;

                    return (
                      <TableRow key={s.subject_code} className="hover:bg-muted/10 transition-colors">
                        <TableCell className="text-xs font-semibold font-mono text-muted-foreground">{s.subject_code}</TableCell>
                        <TableCell className="text-xs font-bold text-foreground">{s.subject_name}</TableCell>
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {formatComponentScores(detail, s.evaluation_type)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {s.evaluation_type === "REMARK" ? (
                            <Badge className={detail.tbm === 1 ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" : "bg-destructive/10 text-destructive border border-destructive/20"}>
                              {detail.tbm === 1 ? "Đạt" : "Chưa đạt"}
                            </Badge>
                          ) : (
                            <span className={cn(
                              "font-bold",
                              (detail.tbm ?? 0) >= 8.0 ? "text-emerald-500" :
                              (detail.tbm ?? 0) >= 6.5 ? "text-primary" :
                              (detail.tbm ?? 0) >= 5.0 ? "text-amber-500" : "text-destructive"
                            )}>
                              {detail.tbm !== null ? detail.tbm.toFixed(1) : "—"}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-[10px] text-muted-foreground font-mono">{detail.updated_at}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {hasDispute ? (
                              <div className="flex items-center gap-1">
                                {status === "PENDING" && (
                                  <Badge className="bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[10px] flex items-center gap-1 font-semibold">
                                    <Clock className="h-3 w-3 animate-pulse" />
                                    Đang xử lý
                                  </Badge>
                                )}
                                {status === "RESOLVED" && (
                                  <Badge className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] flex items-center gap-1 font-semibold">
                                    <CheckCircle className="h-3 w-3" />
                                    Đã sửa
                                  </Badge>
                                )}
                                {status === "REJECTED" && (
                                  <Badge className="bg-destructive/10 text-destructive border border-destructive/20 text-[10px] flex items-center gap-1 font-semibold">
                                    <XCircle className="h-3 w-3" />
                                    Bác bỏ
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              !isTermVerified && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setDisputeSubject(s)}
                                    className="h-7 text-[10px] px-2 text-amber-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 border-amber-200 hover:border-amber-300"
                                  >
                                    Khiếu nại
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleVerifySubject(s.subject_code)}
                                    className="h-7 text-[10px] px-2 text-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                                  >
                                    Khớp
                                  </Button>
                                </>
                              )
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

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-1.5 mt-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="h-8 w-8"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <span className="text-xs font-semibold px-2">
                Trang {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="h-8 w-8"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          {/* Active disputes information bar */}
          {student.subjects.some(s => s[term].is_disputed) && (
            <div className="mt-4 p-3 bg-amber-500/5 border border-amber-500/10 rounded-lg space-y-1.5">
              <div className="text-[11px] font-bold text-amber-500 flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                Thông tin phản hồi khiếu nại môn học
              </div>
              {student.subjects.filter(s => s[term].is_disputed).map(s => (
                <div key={s.subject_code} className="text-[10px] text-muted-foreground leading-relaxed pl-4 border-l border-amber-300">
                  <span className="font-bold text-foreground">{s.subject_name}</span>: {s[term].dispute_reason} 
                  {s[term].dispute_reply && (
                    <div className="text-emerald-500 font-semibold mt-0.5">{s[term].dispute_reply}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          <DialogFooter className="mt-6 pt-4 border-t border-border flex items-center justify-between gap-3">
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="text-xs">
              Đóng hộp thoại
            </Button>
            {!isTermVerified && (
              <Button 
                onClick={handleVerifyAll} 
                className="bg-emerald-500 hover:bg-emerald-600 text-white gap-1.5 text-xs h-9"
              >
                <ShieldCheck className="h-4 w-4" />
                Xác nhận phê duyệt kết quả học kỳ
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DISPUTE CREATION DIALOG (NESTED) */}
      <Dialog open={disputeSubject !== null} onOpenChange={(open) => { if (!open) setDisputeSubject(null); }}>
        <DialogContent className="max-w-md bg-card border border-border rounded-xl shadow-2xl p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Tạo khiếu nại điểm môn {disputeSubject?.subject_name}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Nhập lý do khiếu nại và tải lên minh chứng để gửi yêu cầu đính chính tới Giáo viên bộ môn.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-foreground uppercase tracking-wide">Môn học</label>
              <Input value={`${disputeSubject?.subject_name} (${disputeSubject?.subject_code})`} disabled className="bg-muted text-xs h-9" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-foreground uppercase tracking-wide">Lý do khiếu nại *</label>
              <Textarea 
                placeholder="Ví dụ: Điểm kiểm tra giữa kỳ nhập nhầm 6.0 thay vì 8.5. Học sinh có đính kèm ảnh bài thi gốc bên dưới." 
                value={disputeReason}
                onChange={e => setDisputeReason(e.target.value)}
                className="text-xs min-h-[90px]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-foreground uppercase tracking-wide">Ảnh minh chứng</label>
              <div className="flex items-center gap-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => document.getElementById("dispute-proof-upload")?.click()}
                  className="h-9 text-xs border-dashed gap-1.5"
                >
                  <Camera className="h-4 w-4" />
                  Chọn ảnh chụp bài thi
                </Button>
                <input 
                  type="file" 
                  id="dispute-proof-upload" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleFileChange}
                />
                {selectedFile && <span className="text-[10px] text-muted-foreground truncate max-w-[180px]">{selectedFile.name}</span>}
              </div>
              
              {disputeProof && (
                <div className="relative mt-2 border border-border rounded-lg overflow-hidden max-h-[140px] flex items-center justify-center bg-muted/30 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={disputeProof} alt="Proof preview" className="max-h-[120px] rounded object-contain" />
                  <Button
                    size="icon"
                    variant="destructive"
                    onClick={() => { setDisputeProof(null); setSelectedFile(null); }}
                    className="absolute top-1 right-1 h-5 w-5 rounded-full"
                  >
                    <XCircle className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setDisputeSubject(null)} disabled={isSubmittingDispute}>
              Hủy
            </Button>
            <Button 
              onClick={handleSubmitDispute} 
              disabled={isSubmittingDispute || !disputeReason.trim()}
              className="bg-amber-500 hover:bg-amber-600 text-white gap-1.5 h-9 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              Gửi yêu cầu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
