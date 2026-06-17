"use client";

import * as React from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar, { TeacherTabId } from "@/components/layout/AppSidebar";
import Header from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge"; // Chú ý: Cần kiểm tra xem badge có sẵn không. Nếu chưa ta tự làm một div badge đơn giản
import { 
  Users, 
  CheckCircle, 
  AlertCircle, 
  TrendingUp, 
  Plus, 
  ArrowRight,
  Download
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function TeacherPage() {
  const [activeTab, setActiveTab] = React.useState<TeacherTabId>("dashboard");

  const { user } = useAuth();

  // Mock dữ liệu cho Sổ điểm
  const mockGrades = [
    { id: "HS001", name: "Nguyễn Văn Hoàng", class: "12A1", math: { oral: [9, 8], test15m: [8.5], midterm: 9.0, final: 9.5 } },
    { id: "HS002", name: "Trần Thị Lan", class: "12A1", math: { oral: [7, 8], test15m: [7.5], midterm: 8.0, final: 8.5 } },
    { id: "HS003", name: "Lê Hoàng Nam", class: "12A1", math: { oral: [6, 7], test15m: [6.0], midterm: 7.0, final: 7.5 } },
    { id: "HS004", name: "Phạm Thảo Vy", class: "12A1", math: { oral: [10, 9], test15m: [9.5], midterm: 9.5, final: 10.0 } },
    { id: "HS005", name: "Đỗ Minh Tuấn", class: "12A1", math: { oral: [5, 6], test15m: [6.5], midterm: 5.5, final: 6.0 } },
  ];

  // Mock dữ liệu học sinh
  const mockStudents = [
    { id: "HS001", name: "Nguyễn Văn Hoàng", dob: "12/04/2008", gender: "Nam", address: "Hà Nội", status: "Đang học" },
    { id: "HS002", name: "Trần Thị Lan", dob: "25/08/2008", gender: "Nữ", address: "Hải Phòng", status: "Đang học" },
    { id: "HS003", name: "Lê Hoàng Nam", dob: "03/11/2008", gender: "Nam", address: "Nam Định", status: "Đang học" },
    { id: "HS004", name: "Phạm Thảo Vy", dob: "17/02/2008", gender: "Nữ", address: "Hà Nội", status: "Đang học" },
    { id: "HS005", name: "Đỗ Minh Tuấn", dob: "30/09/2008", gender: "Nam", address: "Bắc Ninh", status: "Đang học" },
  ];

  // Mock dữ liệu phê duyệt
  const mockApprovals = [
    { id: "RQ001", student: "Lê Hoàng Nam", subject: "Toán học", column: "Điểm giữa kỳ", oldValue: "6.0", newValue: "7.0", reason: "Chấm sót điểm bài thi", date: "15/06/2026", status: "Chờ phê duyệt" },
    { id: "RQ002", student: "Đỗ Minh Tuấn", subject: "Vật lý", column: "Điểm 15 phút", oldValue: "4.5", newValue: "6.5", reason: "Phúc khảo bài kiểm tra", date: "14/06/2026", status: "Đã phê duyệt" },
  ];

  // Render nội dung theo Tab đang hoạt động
  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <div className="space-y-6">
            {/* Header Chào mừng */}
            <div>
              <h1 className="text-xl font-bold text-foreground">Chào mừng trở lại, {user?.full_name}</h1>
              <p className="text-xs text-muted-foreground mt-1">Dưới đây là tổng quan nhanh hoạt động giảng dạy của bạn hôm nay.</p>
            </div>

            {/* Thống kê thẻ số liệu */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="rounded-[4px] border border-border bg-card shadow-none">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <span className="text-xs font-semibold text-muted-foreground">Tổng số học sinh</span>
                  <Users className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono">45</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Lớp chủ nhiệm 12A1</p>
                </CardContent>
              </Card>

              <Card className="rounded-[4px] border border-border bg-card shadow-none">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <span className="text-xs font-semibold text-muted-foreground">Điểm TB Lớp học</span>
                  <TrendingUp className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono">8.24</div>
                  <p className="text-[10px] text-green-600 mt-1">Tăng +0.15 học kỳ trước</p>
                </CardContent>
              </Card>

              <Card className="rounded-[4px] border border-border bg-card shadow-none">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <span className="text-xs font-semibold text-muted-foreground">Phê duyệt chờ xử lý</span>
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono text-amber-600">1</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Yêu cầu sửa điểm giữa kỳ</p>
                </CardContent>
              </Card>

              <Card className="rounded-[4px] border border-border bg-card shadow-none">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <span className="text-xs font-semibold text-muted-foreground">Hoàn thành Sổ điểm</span>
                  <CheckCircle className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono">92%</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Hạn cuối nộp sổ: 20/06</p>
                </CardContent>
              </Card>
            </div>

            {/* Layout cột bất đối xứng Grid 70/30 */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Lịch dạy học & việc cần làm (70%) */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="rounded-[4px] border border-border bg-card shadow-none">
                  <CardHeader>
                    <CardTitle className="text-sm font-bold text-foreground">Hoạt động gần đây</CardTitle>
                    <CardDescription className="text-[11px]">Các hoạt động cập nhật điểm số và hồ sơ học sinh lớp 12A1.</CardDescription>
                  </CardHeader>
                  <CardContent className="px-0">
                    <div className="divide-y divide-border text-xs">
                      <div className="flex items-center justify-between p-4 hover:bg-accent/40 transition-all duration-200">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-primary" />
                          <div>
                            <p className="font-semibold text-foreground">Đã nhập điểm Cuối kỳ môn Toán học</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">Lớp 12A1 · 45 học sinh</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">10 phút trước</span>
                      </div>
                      <div className="flex items-center justify-between p-4 hover:bg-accent/40 transition-all duration-200">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-primary" />
                          <div>
                            <p className="font-semibold text-foreground">Đã gửi yêu cầu sửa điểm cho học sinh Lê Hoàng Nam</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">Lý do: Chấm sót điểm bài thi giữa kỳ</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">2 giờ trước</span>
                      </div>
                      <div className="flex items-center justify-between p-4 hover:bg-accent/40 transition-all duration-200">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-border" />
                          <div>
                            <p className="font-semibold text-foreground">Cập nhật hồ sơ học sinh Trần Thị Lan</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">Thay đổi thông tin liên lạc của phụ huynh</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">Hôm qua</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Lối tắt truy cập nhanh (30%) */}
              <div className="space-y-6">
                <Card className="rounded-[4px] border border-border bg-card shadow-none">
                  <CardHeader>
                    <CardTitle className="text-sm font-bold text-foreground">Truy cập nhanh</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button 
                      onClick={() => setActiveTab("gradebook")} 
                      className="w-full justify-between rounded-[2px] bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/95"
                    >
                      <span>Mở sổ điểm điện tử</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={() => setActiveTab("students")} 
                      variant="outline" 
                      className="w-full justify-between rounded-[2px] border-border text-xs font-semibold text-foreground hover:bg-accent"
                    >
                      <span>Xem danh sách lớp chủ nhiệm</span>
                      <Users className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={() => setActiveTab("approvals")} 
                      variant="outline" 
                      className="w-full justify-between rounded-[2px] border-border text-xs font-semibold text-foreground hover:bg-accent"
                    >
                      <span>Yêu cầu phê duyệt</span>
                      <Badge className="bg-amber-600/10 text-amber-700 hover:bg-amber-600/10 border-none font-bold font-mono px-1.5 py-0">1</Badge>
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        );

      case "students":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-foreground">Hồ sơ Học sinh - Lớp 12A1</h1>
                <p className="text-xs text-muted-foreground mt-1">Danh sách học sinh chính thức được quản lý bởi GVCN Nguyễn Văn An.</p>
              </div>
              <Button className="rounded-[2px] bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/95 h-9 gap-1.5 self-start sm:self-center">
                <Plus className="h-4 w-4" />
                <span>Thêm học sinh</span>
              </Button>
            </div>

            <Card className="rounded-[4px] border border-border bg-card shadow-none">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-accent/40">
                    <TableRow className="border-b border-border">
                      <TableHead className="w-12 text-center text-xs font-bold text-foreground">STT</TableHead>
                      <TableHead className="w-28 text-xs font-bold text-foreground">Mã học sinh</TableHead>
                      <TableHead className="text-xs font-bold text-foreground">Họ và Tên</TableHead>
                      <TableHead className="w-36 text-xs font-bold text-foreground">Ngày sinh</TableHead>
                      <TableHead className="w-24 text-xs font-bold text-foreground">Giới tính</TableHead>
                      <TableHead className="w-36 text-xs font-bold text-foreground">Quê quán</TableHead>
                      <TableHead className="w-32 text-center text-xs font-bold text-foreground">Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs text-foreground font-medium">
                    {mockStudents.map((student, i) => (
                      <TableRow key={student.id} className="border-b border-border hover:bg-accent/20 transition-all duration-200">
                        <TableCell className="text-center font-mono">{i + 1}</TableCell>
                        <TableCell className="font-mono font-semibold">{student.id}</TableCell>
                        <TableCell className="font-bold text-primary">{student.name}</TableCell>
                        <TableCell className="font-mono">{student.dob}</TableCell>
                        <TableCell>{student.gender}</TableCell>
                        <TableCell>{student.address}</TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                            {student.status}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        );

      case "approvals":
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-xl font-bold text-foreground">Phê duyệt & Sửa điểm</h1>
              <p className="text-xs text-muted-foreground mt-1">Nơi giáo viên gửi yêu cầu sửa điểm lên Ban giám hiệu hoặc phê duyệt các trạng thái tổng kết.</p>
            </div>

            <Card className="rounded-[4px] border border-border bg-card shadow-none">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-accent/40">
                    <TableRow className="border-b border-border">
                      <TableHead className="text-xs font-bold text-foreground">Mã Yêu cầu</TableHead>
                      <TableHead className="text-xs font-bold text-foreground">Học sinh</TableHead>
                      <TableHead className="text-xs font-bold text-foreground">Môn học</TableHead>
                      <TableHead className="text-xs font-bold text-foreground">Cột điểm</TableHead>
                      <TableHead className="w-20 text-center text-xs font-bold text-foreground">Cũ</TableHead>
                      <TableHead className="w-20 text-center text-xs font-bold text-foreground">Mới</TableHead>
                      <TableHead className="text-xs font-bold text-foreground">Lý do</TableHead>
                      <TableHead className="w-32 text-center text-xs font-bold text-foreground">Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs text-foreground font-medium">
                    {mockApprovals.map((req) => (
                      <TableRow key={req.id} className="border-b border-border hover:bg-accent/20 transition-all duration-200">
                        <TableCell className="font-mono font-semibold">{req.id}</TableCell>
                        <TableCell className="font-bold">{req.student}</TableCell>
                        <TableCell>{req.subject}</TableCell>
                        <TableCell>{req.column}</TableCell>
                        <TableCell className="text-center font-mono text-muted-foreground">{req.oldValue}</TableCell>
                        <TableCell className="text-center font-mono font-semibold text-primary">{req.newValue}</TableCell>
                        <TableCell className="text-muted-foreground">{req.reason}</TableCell>
                        <TableCell className="text-center">
                          {req.status === "Chờ phê duyệt" ? (
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              {req.status}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                              {req.status}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        );

      case "gradebook":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-foreground">Sổ điểm Điện tử - Lớp 12A1</h1>
                <p className="text-xs text-muted-foreground mt-1">Môn học: Toán học · Học kỳ I · Năm học: 2025-2026</p>
              </div>
              <Button variant="outline" className="rounded-[2px] border-border text-xs font-semibold text-foreground hover:bg-accent h-9 gap-1.5 self-start sm:self-center">
                <Download className="h-4 w-4" />
                <span>Xuất bảng điểm (Excel)</span>
              </Button>
            </div>

            <Card className="rounded-[4px] border border-border bg-card shadow-none">
              <CardContent className="p-0 overflow-x-auto">
                <Table className="min-w-[800px]">
                  <TableHeader className="bg-accent/40">
                    <TableRow className="border-b border-border">
                      <TableHead className="w-12 text-center text-xs font-bold text-foreground">STT</TableHead>
                      <TableHead className="w-24 text-xs font-bold text-foreground">Mã HS</TableHead>
                      <TableHead className="w-48 text-xs font-bold text-foreground">Họ và Tên</TableHead>
                      <TableHead className="w-40 text-center text-xs font-bold text-foreground">Điểm Miệng (Hệ số 1)</TableHead>
                      <TableHead className="w-40 text-center text-xs font-bold text-foreground">Điểm 15 Phút (Hệ số 1)</TableHead>
                      <TableHead className="w-32 text-center text-xs font-bold text-foreground">Giữa Kỳ (Hệ số 2)</TableHead>
                      <TableHead className="w-32 text-center text-xs font-bold text-foreground">Cuối Kỳ (Hệ số 3)</TableHead>
                      <TableHead className="w-28 text-center text-xs font-bold text-primary">Điểm TB</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs text-foreground font-medium">
                    {mockGrades.map((student, i) => {
                      // Tính điểm trung bình mẫu
                      const oralSum = student.math.oral.reduce((a, b) => a + b, 0);
                      const oralCount = student.math.oral.length;
                      const test15mSum = student.math.test15m.reduce((a, b) => a + b, 0);
                      const test15mCount = student.math.test15m.length;
                      
                      const hs1Sum = (oralCount ? oralSum / oralCount : 0) + (test15mCount ? test15mSum / test15mCount : 0);
                      const hs1Count = (oralCount ? 1 : 0) + (test15mCount ? 1 : 0);
                      
                      const average = (
                        (hs1Count ? hs1Sum / hs1Count : 0) + 
                        (student.math.midterm * 2) + 
                        (student.math.final * 3)
                      ) / (hs1Count + 2 + 3);

                      return (
                        <TableRow key={student.id} className="border-b border-border hover:bg-accent/20 transition-all duration-200">
                          <TableCell className="text-center font-mono">{i + 1}</TableCell>
                          <TableCell className="font-mono font-semibold">{student.id}</TableCell>
                          <TableCell className="font-bold">{student.name}</TableCell>
                          <TableCell className="text-center font-mono">
                            <span className="inline-flex gap-1">
                              {student.math.oral.map((grade, idx) => (
                                <span key={idx} className="bg-accent px-1.5 py-0.5 rounded-[2px]">{grade}</span>
                              ))}
                            </span>
                          </TableCell>
                          <TableCell className="text-center font-mono">
                            <span className="inline-flex gap-1">
                              {student.math.test15m.map((grade, idx) => (
                                <span key={idx} className="bg-accent px-1.5 py-0.5 rounded-[2px]">{grade}</span>
                              ))}
                            </span>
                          </TableCell>
                          <TableCell className="text-center font-mono font-semibold">{student.math.midterm.toFixed(1)}</TableCell>
                          <TableCell className="text-center font-mono font-semibold">{student.math.final.toFixed(1)}</TableCell>
                          <TableCell className="text-center font-mono font-bold text-primary">{average.toFixed(1)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background font-sans">
        {/* Sidebar Giao diện Giáo viên */}
        <AppSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        {/* Khu vực nội dung chính */}
        <div className="flex flex-1 flex-col">
          {/* Header Topbar */}
          <Header />
          
          {/* Vùng xem nội dung Tab */}
          <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto max-w-[1400px] w-full mx-auto">
            {renderContent()}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
