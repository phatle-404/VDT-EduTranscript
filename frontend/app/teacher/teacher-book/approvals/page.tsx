"use client";

import * as React from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  FileCheck2,
  User,
  Search,
  SortAsc,
  SortDesc,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/utils/date";

interface ApprovalRequest {
  id: string;
  studentName: string;
  studentCode: string;
  subject: string;
  gradeColumn: string;
  oldValue: string;
  newValue: string;
  requester: string;
  reason: string;
  requestDate: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  feedback?: string;
}

const INITIAL_REQUESTS: ApprovalRequest[] = [
  {
    id: "REQ001",
    studentName: "Lê Hoàng Nam",
    studentCode: "HS-2026-003",
    subject: "Toán học",
    gradeColumn: "Điểm giữa kỳ",
    oldValue: "6.0",
    newValue: "7.5",
    requester: "Nguyễn Minh Triết (GVBM)",
    reason: "Cộng điểm khuyến khích giải toán cấp trường bị sót",
    requestDate: "2026-06-18 09:30",
    status: "PENDING",
  },
  {
    id: "REQ002",
    studentName: "Nguyễn Văn Hoàng",
    studentCode: "HS-2026-001",
    subject: "Vật lý",
    gradeColumn: "Điểm 15 phút",
    oldValue: "5.0",
    newValue: "7.0",
    requester: "Phạm Quốc Hùng (GVBM)",
    reason: "Chấm phúc khảo bài kiểm tra số 2",
    requestDate: "2026-06-17 14:15",
    status: "APPROVED",
    feedback: "Đã xác nhận kết quả phúc khảo chính xác.",
  },
  {
    id: "REQ003",
    studentName: "Trần Thị Lan",
    studentCode: "HS-2026-002",
    subject: "Hóa học",
    gradeColumn: "Điểm cuối kỳ",
    oldValue: "4.5",
    newValue: "6.0",
    requester: "Vũ Hoàng Yến (GVBM)",
    reason: "Nhập nhầm cột điểm với học sinh khác",
    requestDate: "2026-06-16 10:05",
    status: "PENDING",
  },
  {
    id: "REQ004",
    studentName: "Đỗ Minh Tuấn",
    studentCode: "HS-2026-005",
    subject: "Ngữ văn",
    gradeColumn: "Điểm 1 tiết",
    oldValue: "8.0",
    newValue: "8.5",
    requester: "Lê Thị Thanh (GVBM)",
    reason: "Cộng điểm phát biểu đóng góp bài",
    requestDate: "2026-06-15 16:40",
    status: "REJECTED",
    feedback: "Không chấp nhận cộng điểm kiểm tra chính quy vì lý do phát biểu.",
  },
];

function SortIconDisplay({ sortDir }: { sortDir: "asc" | "desc" }) {
  return sortDir === "asc" ? (
    <SortAsc className="h-3 w-3 text-primary animate-pulse" />
  ) : (
    <SortDesc className="h-3 w-3 text-primary animate-pulse" />
  );
}

export default function ApprovalsPage() {
  const [requests, setRequests] = React.useState<ApprovalRequest[]>(INITIAL_REQUESTS);
  const [filter, setFilter] = React.useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc"); // Mặc định sắp xếp theo ngày yêu cầu phê duyệt mới nhất
  const [selectedReq, setSelectedReq] = React.useState<ApprovalRequest | null>(null);
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [actionType, setActionType] = React.useState<"APPROVE" | "REJECT" | null>(null);
  const [feedback, setFeedback] = React.useState("");


  const handleOpenDetails = (req: ApprovalRequest) => {
    setSelectedReq(req);
    setFeedback(req.feedback || "");
    setDetailsOpen(true);
  };

  const handleAction = (type: "APPROVE" | "REJECT") => {
    setActionType(type);
  };

  const submitAction = () => {
    if (!selectedReq || !actionType) return;

    setRequests((prev) =>
      prev.map((r) =>
        r.id === selectedReq.id
          ? {
              ...r,
              status: actionType === "APPROVE" ? "APPROVED" : "REJECTED",
              feedback: feedback.trim() || undefined,
            }
          : r
      )
    );

    toast.success(
      actionType === "APPROVE"
        ? `Đã phê duyệt yêu cầu thay đổi điểm cho học sinh ${selectedReq.studentName}`
        : `Đã từ chối yêu cầu thay đổi điểm cho học sinh ${selectedReq.studentName}`
    );

    setDetailsOpen(false);
    setSelectedReq(null);
    setActionType(null);
    setFeedback("");
  };

  const getCountForStatus = React.useCallback((statusVal: string) => {
    return requests
      .filter((r) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return r.studentName.toLowerCase().includes(q) || r.studentCode.toLowerCase().includes(q);
      })
      .filter((r) => statusVal === "ALL" || r.status === statusVal)
      .length;
  }, [requests, searchQuery]);

  const filteredRequests = React.useMemo(() => {
    return requests
      .filter((r) => filter === "ALL" || r.status === filter)
      .filter((r) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return r.studentName.toLowerCase().includes(q) || r.studentCode.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const dateA = new Date(a.requestDate.replace(" ", "T"));
        const dateB = new Date(b.requestDate.replace(" ", "T"));
        const timeA = isNaN(dateA.getTime()) ? 0 : dateA.getTime();
        const timeB = isNaN(dateB.getTime()) ? 0 : dateB.getTime();
        return sortDir === "asc" ? timeA - timeB : timeB - timeA;
      });
  }, [requests, filter, searchQuery, sortDir]);

  return (
    <div className="space-y-6">
      {/* CSS custom for active tab line transition */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in-up {
          opacity: 0;
          animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .hover-spotlight {
          position: relative;
        }
        .hover-spotlight::after {
          content: '';
          position: absolute;
          inset: 0;
          border-left: 2px solid var(--primary);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.15s ease;
        }
        .hover-spotlight:hover::after {
          opacity: 1;
        }
      `}} />

      {/* ── [3] Filter Bar ─────────────────────────────────── */}
      <Card className="rounded-sm border border-border bg-card shadow-none">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                id="approval-search"
                placeholder="Tìm kiếm theo mã số hoặc tên học sinh..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-ring transition-all font-medium"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── [4] Table Card (with horizontal status tabs) ─── */}
      <Card className="rounded-sm border border-border bg-card shadow-none overflow-hidden animate-fade-in-up">
        {/* Tabs đồng bộ với tab Danh sách học sinh */}
        <div className="border-b border-border bg-secondary/15 px-4 flex flex-wrap gap-1">
          {(
            [
              { id: "ALL", label: "Tất cả" },
              { id: "PENDING", label: "Chờ phê duyệt" },
              { id: "APPROVED", label: "Đã phê duyệt" },
              { id: "REJECTED", label: "Đã từ chối" },
            ] as const
          ).map((tab) => {
            const isActive = filter === tab.id;
            const count = getCountForStatus(tab.id);
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "px-4 py-3 text-xs font-bold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
                <span className={cn(
                  "rounded-full px-1.5 py-0.5 text-[9px] font-bold font-mono transition-colors",
                  isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[1100px] border-collapse">
              <TableHeader className="bg-secondary/20">
                <TableRow className="border-b border-border">
                  <TableHead className="w-24 text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4">Mã số</TableHead>
                  <TableHead className="w-56 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4">Học sinh</TableHead>
                  <TableHead className="w-48 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4">Môn học / Cột điểm</TableHead>
                  <TableHead className="w-32 text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4">Điểm số</TableHead>
                  <TableHead className="w-56 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4">Người yêu cầu</TableHead>
                  <TableHead
                    className="w-48 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4 cursor-pointer select-none group hover:bg-accent transition-colors"
                    onClick={() => {
                      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
                    }}
                  >
                    <span className="flex items-center gap-1">
                      Ngày yêu cầu
                      <SortIconDisplay sortDir={sortDir} />
                    </span>
                  </TableHead>
                  <TableHead className="text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4">Lý do</TableHead>
                  <TableHead className="w-36 text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4">Trạng thái</TableHead>
                  <TableHead className="w-20 text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 px-4">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs text-foreground">
                {filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-48 text-center bg-card px-4">
                      <div className="flex flex-col items-center gap-2.5 text-muted-foreground py-6">
                        <FileCheck2 className="h-10 w-10 text-muted-foreground/30" />
                        <p className="text-sm font-semibold">Không có yêu cầu nào</p>
                        <p className="text-xs">Không tìm thấy yêu cầu phê duyệt phù hợp với bộ lọc</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests.map((req, idx) => (
                    <TableRow
                      key={req.id}
                      className="border-b border-border hover:bg-accent/30 transition-all duration-200 hover-spotlight"
                      style={{ animationDelay: `${idx * 40}ms` }}
                    >
                      <TableCell className="text-center font-mono text-muted-foreground font-bold py-3 px-4">
                        {req.id}
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-foreground">{req.studentName}</p>
                          <p className="text-[10px] text-muted-foreground font-mono">{req.studentCode}</p>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-foreground">{req.subject}</p>
                          <p className="text-[10px] text-primary font-medium">{req.gradeColumn}</p>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2 font-mono">
                          <span className="text-muted-foreground line-through text-[11px]">{req.oldValue}</span>
                          <span className="text-muted-foreground/40">→</span>
                          <span className="font-bold text-foreground text-sm">{req.newValue}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-muted-foreground/60" />
                          <span className="font-medium">{req.requester}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-mono font-medium">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground/60" />
                          <span>{formatDateTime(req.requestDate)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-4 font-medium text-muted-foreground max-w-xs truncate" title={req.reason}>
                        {req.reason}
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        {req.status === "PENDING" && (
                          <Badge className="bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 border border-amber-500/20 font-bold text-[10px] rounded-[4px] px-2 py-0.5">
                            Chờ duyệt
                          </Badge>
                        )}
                        {req.status === "APPROVED" && (
                          <Badge className="bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 border border-emerald-500/20 font-bold text-[10px] rounded-[4px] px-2 py-0.5">
                            Đã duyệt
                          </Badge>
                        )}
                        {req.status === "REJECTED" && (
                          <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/15 border border-destructive/20 font-bold text-[10px] rounded-[4px] px-2 py-0.5">
                            Đã từ chối
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-[4px] bg-secondary/80 hover:bg-primary hover:text-primary-foreground border border-border active:scale-[0.9] transition-all cursor-pointer shadow-sm"
                          onClick={() => handleOpenDetails(req)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* ── Dialog chi tiết phê duyệt ────────────────────────── */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-lg rounded-sm border-border bg-card">
          {selectedReq && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base font-bold text-foreground">Chi tiết yêu cầu phê duyệt sửa điểm</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground leading-normal">
                  Yêu cầu được gửi bởi giáo viên bộ môn cho học sinh lớp chủ nhiệm của bạn.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-3 text-xs">
                {/* Thông tin chính */}
                <div className="grid grid-cols-2 gap-3 border border-border/60 bg-secondary/10 p-3 rounded-sm">
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Học sinh</p>
                    <p className="font-bold text-foreground mt-0.5">{selectedReq.studentName}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{selectedReq.studentCode}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Môn học & Cột điểm</p>
                    <p className="font-bold text-foreground mt-0.5">{selectedReq.subject}</p>
                    <p className="text-[10px] text-primary font-bold">{selectedReq.gradeColumn}</p>
                  </div>
                  <div className="col-span-2 border-t border-border/40 pt-2 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Điểm thay đổi</p>
                      <div className="flex items-center gap-2 mt-0.5 font-mono">
                        <span className="text-muted-foreground line-through text-[11px]">{selectedReq.oldValue}</span>
                        <span className="text-muted-foreground/40">→</span>
                        <span className="font-bold text-foreground text-sm">{selectedReq.newValue}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase text-right">Ngày gửi</p>
                      <p className="font-medium text-foreground mt-0.5 text-right font-mono">{formatDateTime(selectedReq.requestDate)}</p>
                    </div>
                  </div>
                </div>

                {/* GVBM & Lý do */}
                <div className="space-y-2">
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Giáo viên yêu cầu</p>
                    <p className="font-semibold text-foreground mt-0.5 flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-muted-foreground/60" />
                      {selectedReq.requester}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Lý do thay đổi</p>
                    <p className="font-medium text-muted-foreground bg-secondary/35 p-2 rounded-sm border border-border/30 leading-relaxed mt-0.5">
                      {selectedReq.reason}
                    </p>
                  </div>
                </div>

                {/* Form phản hồi/phản biện */}
                {selectedReq.status === "PENDING" && actionType === null ? (
                  <div className="space-y-1.5">
                    <label htmlFor="ref-feedback" className="text-[10px] font-bold text-muted-foreground uppercase">Ghi chú phê duyệt (Không bắt buộc)</label>
                    <Textarea
                      id="ref-feedback"
                      placeholder="Nhập ghi chú phản hồi..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className="h-16 text-xs rounded-sm border-border resize-none"
                    />
                  </div>
                ) : selectedReq.status !== "PENDING" ? (
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Ghi chú phản hồi của bạn</p>
                    <p className="font-medium text-muted-foreground bg-secondary/35 p-2 rounded-sm border border-border/30 leading-relaxed mt-0.5 italic">
                      {selectedReq.feedback || "Không có phản hồi nào."}
                    </p>
                  </div>
                ) : null}

                {/* Xác nhận hành động */}
                {actionType !== null && (
                  <div className={cn(
                    "p-3 rounded-sm border flex items-start gap-2",
                    actionType === "APPROVE" 
                      ? "bg-emerald-500/5 text-emerald-700 border-emerald-500/10" 
                      : "bg-destructive/5 text-destructive border-destructive/10"
                  )}>
                    {actionType === "APPROVE" ? (
                      <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1 min-w-0">
                      <p className="font-bold">
                        {actionType === "APPROVE" ? "Xác nhận đồng ý phê duyệt" : "Xác nhận từ chối yêu cầu"}
                      </p>
                      <p className="text-[10px] opacity-80 leading-normal">
                        {actionType === "APPROVE" 
                          ? "Khi đồng ý, điểm số mới của học sinh sẽ chính thức được cập nhật vào sổ học bạ điện tử."
                          : "Khi từ chối, yêu cầu sửa điểm sẽ bị hủy bỏ và giữ nguyên điểm số ban đầu."}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="pt-2 gap-2 sm:gap-0">
                {selectedReq.status === "PENDING" && actionType === null ? (
                  <>
                    <Button
                      variant="destructive"
                      className="rounded-sm text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/95 active:scale-[0.98] transition-all cursor-pointer"
                      onClick={() => handleAction("REJECT")}
                    >
                      Từ chối
                    </Button>
                    <Button
                      className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer"
                      onClick={() => handleAction("APPROVE")}
                    >
                      Phê duyệt
                    </Button>
                  </>
                ) : actionType !== null ? (
                  <>
                    <Button
                      variant="outline"
                      className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
                      onClick={() => setActionType(null)}
                    >
                      Quay lại
                    </Button>
                    <Button
                      variant={actionType === "APPROVE" ? "default" : "destructive"}
                      className={cn(
                        "rounded-sm text-xs font-bold active:scale-[0.98] transition-all cursor-pointer",
                        actionType === "APPROVE" ? "bg-primary text-primary-foreground hover:bg-primary/95" : ""
                      )}
                      onClick={submitAction}
                    >
                      Xác nhận
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
                    onClick={() => { setDetailsOpen(false); setSelectedReq(null); }}
                  >
                    Đóng lại
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
