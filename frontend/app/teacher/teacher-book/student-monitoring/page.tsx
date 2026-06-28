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
import {
  Users,
  Search,
  RefreshCw,
  Download,
  Save,
  ShieldCheck,
  AlertTriangle,
  Award,
  CheckSquare,
  Sparkles,
  HelpCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  studentMonitoringService,
  calculateTermGpa,
  calculateYearGpa,
  evaluateTermRank,
  evaluateYearRank,
  calculateSubjectCnTbm
} from "@/services/student-monitoring";
import { StudentMonitoringRow, SUBJECT_LIST } from "./mock-monitoring-data";
import { DetailGradeModal } from "@/components/gradebook/DetailGradeModal";

export default function StudentMonitoringPage() {
  const [data, setData] = React.useState<StudentMonitoringRow[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [rankFilter, setRankFilter] = React.useState<string>("ALL");
  const [isSyncing, setIsSyncing] = React.useState(false);

  // Modal State
  const [selectedStudent, setSelectedStudent] = React.useState<StudentMonitoringRow | null>(null);
  const [selectedTerm, setSelectedTerm] = React.useState<"hk1" | "hk2" | null>(null);
  const [isDetailOpen, setIsDetailOpen] = React.useState(false);

  // Initialize monitoring data
  React.useEffect(() => {
    const monitoringData = studentMonitoringService.getMonitoringData();
    setData(monitoringData);
  }, []);

  // Sync simulation
  const handleSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      const synced = studentMonitoringService.syncData();
      setData(synced);
      setIsSyncing(false);
      toast.success("Đồng bộ điểm thành công từ hệ thống giáo viên bộ môn!");
    }, 1200);
  };

  // Save comments locally
  const handleSave = () => {
    studentMonitoringService.saveMonitoringData(data);
    toast.success("Đã lưu nhận xét học bạ của giáo viên chủ nhiệm vào LocalStorage!");
  };

  // Update advisor remark locally in state
  const handleRemarkChange = (studentId: number, remark: string) => {
    setData(prev =>
      prev.map(row => (row.student_id === studentId ? { ...row, homeroom_remark: remark } : row))
    );
  };

  // Update student detail data in state (from modal actions)
  const handleUpdateStudent = (updatedStudent: StudentMonitoringRow) => {
    const updatedData = data.map(row => 
      row.student_id === updatedStudent.student_id ? updatedStudent : row
    );
    setData(updatedData);
    studentMonitoringService.saveMonitoringData(updatedData);
  };

  // Trigger Detail Modal
  const openDetail = (student: StudentMonitoringRow, term: "hk1" | "hk2") => {
    setSelectedStudent(student);
    setSelectedTerm(term);
    setIsDetailOpen(true);
  };

  // Calculations for dashboard indicators
  const totalStudents = data.length;
  const pendingDisputes = data.reduce((total, student) => {
    return total + student.subjects.reduce((sum, s) => {
      const h1Dispute = s.hk1.is_disputed && s.hk1.dispute_status === "PENDING" ? 1 : 0;
      const h2Dispute = s.hk2.is_disputed && s.hk2.dispute_status === "PENDING" ? 1 : 0;
      return sum + h1Dispute + h2Dispute;
    }, 0);
  }, 0);

  const verifiedCount = data.filter(s => s.is_verified_hk1 || s.is_verified_hk2).length;

  // Filter student rows based on search and rank
  const filteredData = data.filter(student => {
    const matchesSearch =
      student.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.student_code.toLowerCase().includes(searchQuery.toLowerCase());

    if (rankFilter === "ALL") return matchesSearch;

    // Check if term 1, term 2, or whole year matches filter
    const rankHk1 = evaluateTermRank(student, "hk1");
    const rankHk2 = evaluateTermRank(student, "hk2");
    const rankCn = evaluateYearRank(student);

    return matchesSearch && (rankHk1 === rankFilter || rankHk2 === rankFilter || rankCn === rankFilter);
  });

  // Client-side Excel Export using HTML Excel XML Blob (Zero dependency, preserves colors & rowspans!)
  const handleExport = () => {
    if (data.length === 0) return;

    let rowHtml = "";
    filteredData.forEach((student, idx) => {
      const stt = idx + 1;
      
      // Calculate data rows
      const hk1Gpa = calculateTermGpa(student, "hk1")?.toFixed(1) || "—";
      const hk2Gpa = calculateTermGpa(student, "hk2")?.toFixed(1) || "—";
      const cnGpa = calculateYearGpa(student)?.toFixed(1) || "—";

      const hk1Rank = evaluateTermRank(student, "hk1");
      const hk2Rank = evaluateTermRank(student, "hk2");
      const cnRank = evaluateYearRank(student);

      // Subject values
      const getSubjectVal = (sCode: string, termKey: "hk1" | "hk2" | "cn") => {
        const sub = student.subjects.find(s => s.subject_code === sCode);
        if (!sub) return "—";
        if (termKey === "cn") {
          if (sub.evaluation_type === "REMARK") {
            const hk2 = sub.hk2.tbm;
            return hk2 === 1 ? "Đạt" : "Chưa đạt";
          }
          return calculateSubjectCnTbm(sub.hk1.tbm, sub.hk2.tbm)?.toFixed(1) || "—";
        }
        const detail = sub[termKey];
        if (sub.evaluation_type === "REMARK") {
          return detail.tbm === 1 ? "Đạt" : "Chưa đạt";
        }
        return detail.tbm?.toFixed(1) || "—";
      };

      // Row 1: HK1
      rowHtml += `
        <tr>
          <td rowspan="3" style="text-align:center; vertical-align:middle; border:0.5pt solid #000000;">${stt}</td>
          <td rowspan="3" style="text-align:left; vertical-align:middle; font-weight:bold; border:0.5pt solid #000000;">${student.full_name}<br/><span style="font-size:9pt; font-weight:normal; color:#666666;">${student.student_code}</span></td>
          <td style="text-align:center; border:0.5pt solid #000000; background-color:#eef2f7;">Học kỳ I</td>
          ${SUBJECT_LIST.map(sub => `<td style="text-align:center; border:0.5pt solid #000000;">${getSubjectVal(sub.code, "hk1")}</td>`).join("")}
          <td style="text-align:center; font-weight:bold; border:0.5pt solid #000000;">${hk1Gpa}</td>
          <td style="text-align:center; border:0.5pt solid #000000;">${hk1Rank}</td>
          <td rowspan="3" style="text-align:left; vertical-align:middle; border:0.5pt solid #000000;">${student.homeroom_remark}</td>
        </tr>
      `;

      // Row 2: HK2
      rowHtml += `
        <tr>
          <td style="text-align:center; border:0.5pt solid #000000; background-color:#eef2f7;">Học kỳ II</td>
          ${SUBJECT_LIST.map(sub => `<td style="text-align:center; border:0.5pt solid #000000;">${getSubjectVal(sub.code, "hk2")}</td>`).join("")}
          <td style="text-align:center; font-weight:bold; border:0.5pt solid #000000;">${hk2Gpa}</td>
          <td style="text-align:center; border:0.5pt solid #000000;">${hk2Rank}</td>
        </tr>
      `;

      // Row 3: Cả năm
      rowHtml += `
        <tr>
          <td style="text-align:center; border:0.5pt solid #000000; background-color:#e2e8f0; font-weight:bold;">Cả năm</td>
          ${SUBJECT_LIST.map(sub => `<td style="text-align:center; border:0.5pt solid #000000; font-weight:bold; background-color:#f8fafc;">${getSubjectVal(sub.code, "cn")}</td>`).join("")}
          <td style="text-align:center; font-weight:bold; border:0.5pt solid #000000; background-color:#f1f5f9;">${cnGpa}</td>
          <td style="text-align:center; font-weight:bold; border:0.5pt solid #000000; background-color:#f1f5f9;">${cnRank}</td>
        </tr>
      `;
    });

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
        <style>
          table { border-collapse: collapse; }
          th { background-color: #3b82f6; color: #ffffff; font-weight: bold; border: 0.5pt solid #000000; text-align: center; font-family: Arial; font-size: 10pt; }
          td { font-family: Arial; font-size: 10pt; border: 0.5pt solid #000000; }
        </style>
      </head>
      <body>
        <h2>BÁO CÁO KẾT QUẢ HỌC TẬP LỚP CHỦ NHIỆM</h2>
        <table border="1">
          <thead>
            <tr>
              <th rowspan="2">STT</th>
              <th rowspan="2">Họ và tên</th>
              <th rowspan="2">Kỳ học</th>
              <th colspan="${SUBJECT_LIST.length}">Điểm TB môn học</th>
              <th rowspan="2">ĐTB các môn</th>
              <th rowspan="2">Xếp loại</th>
              <th rowspan="2">Nhận xét của GVCN</th>
            </tr>
            <tr>
              ${SUBJECT_LIST.map(sub => `<th>${sub.name}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rowHtml}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([excelHtml], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Bao_Cao_Theo_Doi_Hoc_Sinh_${new Date().getFullYear()}.xls`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Đã xuất báo cáo Excel thành công!");
  };

  return (
    <div className="space-y-6">
      {/* ── Metric Summary Cards ───────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Học sinh lớp chủ nhiệm</p>
              <h3 className="text-xl font-black text-foreground mt-0.5">{totalStudents} Học sinh</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-500">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Học kỳ đã phê duyệt</p>
              <h3 className="text-xl font-black text-foreground mt-0.5">{verifiedCount} Học sinh</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-amber-500/10 text-amber-500">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Khiếu nại điểm chờ xử lý</p>
              <h3 className="text-xl font-black text-foreground mt-0.5">
                {pendingDisputes} Yêu cầu
              </h3>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-indigo-500/10 text-indigo-500">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Học lực loại Tốt</p>
              <h3 className="text-xl font-black text-foreground mt-0.5">
                {data.filter(s => evaluateYearRank(s) === "Tốt").length} Học sinh
              </h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Control Bar ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-card border border-border rounded-xl shadow-sm">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Tìm theo tên, mã học sinh..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 h-10 text-xs"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide whitespace-nowrap">Học lực:</label>
            <select
              value={rankFilter}
              onChange={e => setRankFilter(e.target.value)}
              className="h-10 text-xs px-3 border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 w-full sm:w-32 cursor-pointer"
            >
              <option value="ALL">Tất cả</option>
              <option value="Tốt">Tốt</option>
              <option value="Khá">Khá</option>
              <option value="Đạt">Đạt</option>
              <option value="Chưa đạt">Chưa đạt</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <Button
            variant="outline"
            onClick={handleSync}
            disabled={isSyncing}
            className="h-10 text-xs gap-1.5 cursor-pointer font-semibold border-primary/20 text-primary hover:bg-primary/5"
          >
            <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
            Đồng bộ từ hệ thống
          </Button>
          <Button
            variant="outline"
            onClick={handleExport}
            className="h-10 text-xs gap-1.5 cursor-pointer font-semibold"
          >
            <Download className="h-4 w-4" />
            Xuất Excel
          </Button>
          <Button
            onClick={handleSave}
            className="h-10 text-xs gap-1.5 cursor-pointer font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Save className="h-4 w-4" />
            Lưu nhận xét
          </Button>
        </div>
      </div>

      {/* ── Bảng tổng hợp rowspan ───────────────────────────────── */}
      <div className="border border-border rounded-xl overflow-hidden bg-card shadow-sm">
        <div className="overflow-x-auto">
          <Table className="border-collapse">
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[60px] text-center text-xs font-bold text-foreground border-r border-border">STT</TableHead>
                <TableHead className="w-[180px] text-xs font-bold text-foreground border-r border-border">Họ và tên</TableHead>
                <TableHead className="w-[100px] text-center text-xs font-bold text-foreground border-r border-border">Kỳ học</TableHead>
                {/* Dynamic Subject Subheaders */}
                {SUBJECT_LIST.map(sub => (
                  <TableHead 
                    key={sub.code} 
                    title={sub.name}
                    className="w-[70px] text-center text-xs font-bold text-foreground border-r border-border p-1"
                  >
                    <div className="truncate max-w-[60px] mx-auto text-[11px]">
                      {sub.code === "THE_DUC" ? "TD" : sub.name.substring(0, 4)}
                    </div>
                  </TableHead>
                ))}
                <TableHead className="w-[100px] text-center text-xs font-bold text-foreground border-r border-border">ĐTB chung</TableHead>
                <TableHead className="w-[100px] text-center text-xs font-bold text-foreground border-r border-border">Xếp loại</TableHead>
                <TableHead className="min-w-[200px] text-xs font-bold text-foreground">Nhận xét của GVCN</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={SUBJECT_LIST.length + 6} className="text-center py-12 text-sm text-muted-foreground font-medium">
                    Không tìm thấy học sinh nào phù hợp
                  </TableCell>
                </TableRow>
              ) : (
                filteredData.map((student, idx) => {
                  const stt = idx + 1;
                  
                  // Calculate dynamic scores & rank for terms
                  const hk1Gpa = calculateTermGpa(student, "hk1");
                  const hk2Gpa = calculateTermGpa(student, "hk2");
                  const cnGpa = calculateYearGpa(student);

                  const hk1Rank = evaluateTermRank(student, "hk1");
                  const hk2Rank = evaluateTermRank(student, "hk2");
                  const cnRank = evaluateYearRank(student);

                  const getSubjectTbm = (subCode: string, termKey: "hk1" | "hk2" | "cn") => {
                    const sub = student.subjects.find(s => s.subject_code === subCode);
                    if (!sub) return null;
                    if (termKey === "cn") {
                      if (sub.evaluation_type === "REMARK") {
                        const hk2Val = sub.hk2.tbm;
                        return hk2Val === 1 ? "Đạt" : "Chưa đạt";
                      }
                      return calculateSubjectCnTbm(sub.hk1.tbm, sub.hk2.tbm);
                    }
                    const detail = sub[termKey];
                    if (sub.evaluation_type === "REMARK") {
                      return detail.tbm === 1 ? "Đạt" : "Chưa đạt";
                    }
                    return detail.tbm;
                  };

                  const getScoreColor = (val: any) => {
                    if (val === null || val === undefined) return "text-muted-foreground";
                    if (val === "Đạt") return "text-emerald-500 font-bold";
                    if (val === "Chưa đạt") return "text-destructive font-bold";
                    
                    const score = Number(val);
                    if (score >= 8.0) return "text-emerald-500 font-semibold";
                    if (score >= 6.5) return "text-primary font-semibold";
                    if (score >= 5.0) return "text-amber-500 font-semibold";
                    return "text-destructive font-semibold";
                  };

                  return (
                    <React.Fragment key={student.student_id}>
                      {/* ── ROW 1: Học kỳ 1 ── */}
                      <TableRow className="hover:bg-muted/5 transition-colors border-t border-border">
                        <TableCell rowspan={3} className="text-center font-bold text-xs text-muted-foreground border-r border-border">
                          {stt}
                        </TableCell>
                        <TableCell rowspan={3} className="border-r border-border">
                          <div className="space-y-0.5">
                            <div className="font-bold text-xs text-foreground leading-tight">{student.full_name}</div>
                            <div className="text-[10px] text-muted-foreground font-mono font-medium">{student.student_code}</div>
                          </div>
                        </TableCell>
                        <TableCell className="text-center border-r border-border p-2">
                          <button
                            onClick={() => openDetail(student, "hk1")}
                            className="text-[11px] font-bold text-primary hover:underline hover:text-primary-hover flex items-center justify-center gap-1 mx-auto"
                          >
                            Học kỳ I
                            {student.is_verified_hk1 && <ShieldCheck className="h-3 w-3 text-emerald-500" />}
                          </button>
                        </TableCell>
                        {/* Subjects column cells */}
                        {SUBJECT_LIST.map(sub => {
                          const val = getSubjectTbm(sub.code, "hk1");
                          return (
                            <TableCell key={sub.code} className="text-center border-r border-border text-xs p-1">
                              <span className={getScoreColor(val)}>
                                {val !== null ? (typeof val === "number" ? val.toFixed(1) : val) : "—"}
                              </span>
                            </TableCell>
                          );
                        })}
                        {/* GPA chung */}
                        <TableCell className="text-center border-r border-border text-xs font-bold">
                          {hk1Gpa !== null ? hk1Gpa.toFixed(1) : "—"}
                        </TableCell>
                        {/* Xếp loại */}
                        <TableCell className="text-center border-r border-border text-xs font-semibold">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px]",
                            hk1Rank === "Tốt" ? "bg-emerald-500/10 text-emerald-500" :
                            hk1Rank === "Khá" ? "bg-primary/10 text-primary" :
                            hk1Rank === "Đạt" ? "bg-amber-500/10 text-amber-500" : "bg-destructive/10 text-destructive"
                          )}>
                            {hk1Rank}
                          </span>
                        </TableCell>
                        {/* Nhận xét của GVCN */}
                        <TableCell rowspan={3} className="p-2 align-middle">
                          <Textarea
                            placeholder="Nhập nhận xét tổng kết năm học của học sinh..."
                            value={student.homeroom_remark}
                            onChange={e => handleRemarkChange(student.student_id, e.target.value)}
                            className="text-xs resize-none h-[115px] border-none focus-visible:ring-1 focus-visible:ring-primary/20 shadow-none bg-transparent hover:bg-muted/10 focus:bg-card focus:border transition-all rounded-lg p-2 leading-relaxed"
                          />
                        </TableCell>
                      </TableRow>

                      {/* ── ROW 2: Học kỳ 2 ── */}
                      <TableRow className="hover:bg-muted/5 transition-colors border-t border-border/50">
                        <TableCell className="text-center border-r border-border p-2">
                          <button
                            onClick={() => openDetail(student, "hk2")}
                            className="text-[11px] font-bold text-primary hover:underline hover:text-primary-hover flex items-center justify-center gap-1 mx-auto"
                          >
                            Học kỳ II
                            {student.is_verified_hk2 && <ShieldCheck className="h-3 w-3 text-emerald-500" />}
                          </button>
                        </TableCell>
                        {SUBJECT_LIST.map(sub => {
                          const val = getSubjectTbm(sub.code, "hk2");
                          return (
                            <TableCell key={sub.code} className="text-center border-r border-border text-xs p-1">
                              <span className={getScoreColor(val)}>
                                {val !== null ? (typeof val === "number" ? val.toFixed(1) : val) : "—"}
                              </span>
                            </TableCell>
                          );
                        })}
                        <TableCell className="text-center border-r border-border text-xs font-bold">
                          {hk2Gpa !== null ? hk2Gpa.toFixed(1) : "—"}
                        </TableCell>
                        <TableCell className="text-center border-r border-border text-xs font-semibold">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px]",
                            hk2Rank === "Tốt" ? "bg-emerald-500/10 text-emerald-500" :
                            hk2Rank === "Khá" ? "bg-primary/10 text-primary" :
                            hk2Rank === "Đạt" ? "bg-amber-500/10 text-amber-500" : "bg-destructive/10 text-destructive"
                          )}>
                            {hk2Rank}
                          </span>
                        </TableCell>
                      </TableRow>

                      {/* ── ROW 3: Cả năm ── */}
                      <TableRow className="hover:bg-muted/5 transition-colors border-t border-border/50 bg-muted/10">
                        <TableCell className="text-center border-r border-border p-2 font-bold text-[11px] bg-muted/20">
                          Cả năm
                        </TableCell>
                        {SUBJECT_LIST.map(sub => {
                          const val = getSubjectTbm(sub.code, "cn");
                          return (
                            <TableCell key={sub.code} className="text-center border-r border-border text-xs font-bold p-1 bg-muted/10">
                              <span className={getScoreColor(val)}>
                                {val !== null ? (typeof val === "number" ? val.toFixed(1) : val) : "—"}
                              </span>
                            </TableCell>
                          );
                        })}
                        <TableCell className="text-center border-r border-border text-xs font-black bg-muted/20">
                          {cnGpa !== null ? cnGpa.toFixed(1) : "—"}
                        </TableCell>
                        <TableCell className="text-center border-r border-border text-xs font-bold bg-muted/20">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-black",
                            cnRank === "Tốt" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" :
                            cnRank === "Khá" ? "bg-primary/15 text-primary-hover" :
                            cnRank === "Đạt" ? "bg-amber-500/15 text-amber-600 dark:text-amber-400" : "bg-destructive/15 text-destructive"
                          )}>
                            {cnRank}
                          </span>
                        </TableCell>
                      </TableRow>
                    </React.Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* ── Detail Term Modal ──────────────────────────────────── */}
      <DetailGradeModal
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        student={selectedStudent}
        term={selectedTerm}
        onUpdateStudent={handleUpdateStudent}
      />
    </div>
  );
}
