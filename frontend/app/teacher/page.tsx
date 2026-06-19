"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  CalendarDays,
  Clock,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function TeacherPage() {
  const router = useRouter();
  const { user } = useAuth();

  // Mock dữ liệu phê duyệt
  const mockApprovals = [
    { id: "RQ001", student: "Lê Hoàng Nam", subject: "Toán học", column: "Điểm giữa kỳ", oldValue: "6.0", newValue: "7.0", reason: "Chấm sót điểm bài thi", date: "15/06/2026", status: "Chờ phê duyệt" },
    { id: "RQ002", student: "Đỗ Minh Tuấn", subject: "Vật lý", column: "Điểm 15 phút", oldValue: "4.5", newValue: "6.5", reason: "Phúc khảo bài kiểm tra", date: "14/06/2026", status: "Đã phê duyệt" },
  ];

  return (
    <div className="space-y-6">
      {/* Dynamic Keyframes and Timeline structures */}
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
        .timeline-line {
          position: relative;
        }
        .timeline-line::before {
          content: '';
          position: absolute;
          top: 8px;
          bottom: 8px;
          left: 3px;
          width: 1.5px;
          background-color: var(--border);
        }
        .hover-spotlight {
          position: relative;
        }
        .hover-spotlight::after {
          content: '';
          position: absolute;
          inset: 0;
          border-left: 2.5px solid var(--primary);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.15s ease;
        }
        .hover-spotlight:hover::after {
          opacity: 1;
        }
      `}} />

      {/* ── [1] Header Chào mừng ───────────────────────────── */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="bg-primary/10 text-primary px-2.5 py-0.5 rounded-[4px] text-[10px] font-bold tracking-wider uppercase">
            Bảng điều khiển giáo viên
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] text-muted-foreground font-medium">Trạng thái: Đang hoạt động</span>
        </div>
        <h1 className="text-2xl font-black text-foreground tracking-tight">
          Chào mừng trở lại, <span className="text-primary">{user?.full_name}</span>
        </h1>
        <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground/60" />
          Dưới đây là tổng quan nhanh hoạt động giảng dạy của bạn hôm nay.
        </p>
      </div>

      {/* ── [2] Thống kê thẻ số liệu dạng lưới bất đối xứng ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
        {/* Card 1: Tổng số học sinh (Col span: 4) */}
        <Card className="rounded-sm border border-border bg-card shadow-none lg:col-span-4 flex flex-col justify-between group hover:border-primary/20 transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">Tổng số học sinh</span>
            <Users className="h-4 w-4 text-primary/40 group-hover:text-primary transition-colors" />
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="text-3xl font-extrabold font-mono text-foreground tracking-tight">45</div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Lớp chủ nhiệm: <span className="font-bold text-foreground">12A1</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Điểm TB Lớp học (Col span: 4) */}
        <Card className="rounded-sm border border-border bg-card shadow-none lg:col-span-4 flex flex-col justify-between group hover:border-primary/20 transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">Điểm TB Lớp học</span>
            <TrendingUp className="h-4 w-4 text-primary/40 group-hover:text-primary transition-colors" />
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="text-3xl font-extrabold font-mono text-foreground tracking-tight">8.24</div>
            <div className="inline-flex items-center rounded-[3px] bg-emerald-500/10 dark:bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              Tăng +0.15 so với học kỳ trước
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Phê duyệt chờ xử lý (Col span: 2) */}
        <Card className="rounded-sm border border-border bg-card shadow-none lg:col-span-2 flex flex-col justify-between group hover:border-primary/20 transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">Chờ xử lý</span>
            <AlertCircle className="h-4 w-4 text-amber-500/60 group-hover:text-amber-500 transition-colors" />
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="text-3xl font-extrabold font-mono text-amber-600 dark:text-amber-400 tracking-tight">1</div>
            <p className="text-[10px] text-muted-foreground truncate font-medium">Yêu cầu sửa điểm</p>
          </CardContent>
        </Card>

        {/* Card 4: Hoàn thành Sổ điểm (Col span: 2) */}
        <Card className="rounded-sm border border-border bg-card shadow-none lg:col-span-2 flex flex-col justify-between group hover:border-primary/20 transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">Nộp Sổ điểm</span>
            <CheckCircle className="h-4 w-4 text-primary/40 group-hover:text-primary transition-colors" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-3xl font-extrabold font-mono text-foreground tracking-tight">92%</div>
            <div className="w-full bg-secondary dark:bg-neutral-800 h-1 rounded-full overflow-hidden">
              <div className="bg-primary h-full rounded-full" style={{ width: '92%' }} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── [3] Layout cột bất đối xứng Grid 70/30 ─────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Hoạt động gần đây (70%) */}
        <div className="lg:col-span-2">
          <Card className="rounded-sm border border-border bg-card shadow-none h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">Hoạt động gần đây</CardTitle>
              <CardDescription className="text-[11px] text-muted-foreground">Các hoạt động cập nhật điểm số và hồ sơ học sinh lớp 12A1.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 relative">
              <div className="relative pl-6 space-y-5 timeline-line">
                {/* Hoạt động 1 */}
                <div 
                  className="relative flex flex-col md:flex-row md:items-center justify-between gap-2 p-3 hover:bg-accent/30 rounded-sm transition-all duration-200 hover-spotlight animate-fade-in-up"
                  style={{ animationDelay: '50ms', opacity: 0 }}
                >
                  <div className="absolute left-[-22px] top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-background bg-primary z-10 flex items-center justify-center">
                    <span className="w-1 h-1 rounded-full bg-background" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Đã nhập điểm Cuối kỳ môn Toán học</h4>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Lớp 12A1 · 45 học sinh · Điểm số hợp lệ</p>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono self-start md:self-center">
                    <Clock className="h-3 w-3 text-muted-foreground/60" />
                    10 phút trước
                  </div>
                </div>
                
                {/* Hoạt động 2 */}
                <div 
                  className="relative flex flex-col md:flex-row md:items-center justify-between gap-2 p-3 hover:bg-accent/30 rounded-sm transition-all duration-200 hover-spotlight animate-fade-in-up"
                  style={{ animationDelay: '100ms', opacity: 0 }}
                >
                  <div className="absolute left-[-22px] top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-background bg-primary z-10 flex items-center justify-center">
                    <span className="w-1 h-1 rounded-full bg-background" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Đã gửi yêu cầu sửa điểm cho học sinh Lê Hoàng Nam</h4>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Lý do: Chấm sót điểm bài thi giữa kỳ môn Toán</p>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono self-start md:self-center">
                    <Clock className="h-3 w-3 text-muted-foreground/60" />
                    2 giờ trước
                  </div>
                </div>

                {/* Hoạt động 3 */}
                <div 
                  className="relative flex flex-col md:flex-row md:items-center justify-between gap-2 p-3 hover:bg-accent/30 rounded-sm transition-all duration-200 hover-spotlight animate-fade-in-up"
                  style={{ animationDelay: '150ms', opacity: 0 }}
                >
                  <div className="absolute left-[-22px] top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-background bg-border bg-muted-foreground/30 z-10 flex items-center justify-center">
                    <span className="w-1 h-1 rounded-full bg-background" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-muted-foreground">Cập nhật hồ sơ học sinh Trần Thị Lan</h4>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Thay đổi thông tin liên lạc của phụ huynh · Xác thực thành công</p>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono self-start md:self-center">
                    <Clock className="h-3 w-3 text-muted-foreground/60" />
                    Hôm qua
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lối tắt truy cập nhanh & Phê duyệt (30%) */}
        <div className="space-y-6">
          <Card className="rounded-sm border border-border bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">Truy cập nhanh</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                onClick={() => router.push("/teacher/gradebook")}
                className="w-full justify-between rounded-sm bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer h-9 px-3 group shadow-sm"
              >
                <span>Mở sổ điểm điện tử</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                onClick={() => router.push("/teacher/teacher-book")}
                variant="outline"
                className="w-full justify-between rounded-sm border-border text-xs font-bold text-foreground hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer h-9 px-3 group shadow-sm"
              >
                <span>Sổ chủ nhiệm</span>
                <Users className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </Button>
              <Button
                onClick={() => router.push("/teacher/teacher-book/approvals")}
                variant="outline"
                className="w-full justify-between rounded-sm border-border text-xs font-bold text-foreground hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer h-9 px-3 group shadow-sm"
              >
                <span>Yêu cầu phê duyệt điểm</span>
                <span className="flex items-center gap-1.5">
                  <Badge className="bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 border border-amber-500/20 font-bold font-mono px-1.5 py-0 text-[10px] rounded-[3px]">
                    1
                  </Badge>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                </span>
              </Button>
            </CardContent>
          </Card>

          {/* Phê duyệt gần đây */}
          <Card className="rounded-sm border border-border bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-foreground uppercase tracking-wider">Phê duyệt gần đây</CardTitle>
            </CardHeader>
            <CardContent className="px-0">
              <div className="divide-y divide-border/60 text-xs">
                {mockApprovals.map((req, idx) => (
                  <div 
                    key={req.id} 
                    className="flex items-center justify-between p-3.5 hover:bg-accent/30 transition-all duration-200 hover-spotlight animate-fade-in-up"
                    style={{ animationDelay: `${(idx + 1) * 100}ms`, opacity: 0 }}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-bold text-foreground truncate">{req.student}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{req.subject} · {req.column}</p>
                    </div>
                    <span className={`inline-flex items-center rounded-[4px] px-2 py-0.5 text-[9px] font-bold shrink-0 ml-2 border ${
                      req.status === "Chờ phê duyệt"
                        ? "bg-amber-500/5 text-amber-700 border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30 animate-pulse"
                        : "bg-primary/5 text-primary border-primary/20 dark:bg-primary/10 dark:text-primary-foreground/90 dark:border-primary/30"
                    }`}>
                      {req.status === "Chờ phê duyệt" ? "Chờ duyệt" : "Đã duyệt"}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
