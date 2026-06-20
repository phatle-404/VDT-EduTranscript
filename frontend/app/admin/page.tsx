"use client";

import * as React from "react";
import Header from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  ShieldAlert, 
  Users, 
  Database, 
  Activity, 
  UserPlus, 
  Settings, 
  DownloadCloud, 
  History 
} from "lucide-react";

export default function AdminPage() {
  // Mock dữ liệu nhật ký hệ thống gần đây
  const mockLogs = [
    { id: "LOG001", action: "Đăng nhập hệ thống", user: "teacher01", ip: "192.168.1.15", status: "Thành công", time: "16:40" },
    { id: "LOG002", action: "Cập nhật điểm môn Toán", user: "teacher02", ip: "192.168.1.22", status: "Thành công", time: "16:15" },
    { id: "LOG003", action: "Đăng nhập thất bại", user: "student_unknown", ip: "27.72.105.14", status: "Thất bại", time: "15:58" },
    { id: "LOG004", action: "Sao lưu cơ sở dữ liệu", user: "cron_system", ip: "127.0.0.1", status: "Thành công", time: "15:00" },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0F172A] text-slate-100 font-sans">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800">
        <Header />
      </div>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 lg:p-10 max-w-7xl w-full mx-auto space-y-8 animate-in fade-in duration-300">
        {/* Welcome Section */}
        <div className="rounded-2xl bg-linear-to-r from-emerald-800 via-teal-800 to-cyan-900 p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="relative z-10 space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
              <ShieldAlert className="h-3.5 w-3.5" />
              Hệ thống Quản trị viên
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Bảng điều khiển hệ thống EduTranscript
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              Giám sát hoạt động, quản lý tài khoản người dùng và thực hiện các tác vụ quản trị hệ thống một cách bảo mật.
            </p>
          </div>
          <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 pointer-events-none select-none bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.2)_0,transparent_70%)]" />
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="rounded-xl border-slate-850 bg-slate-900 shadow-lg text-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-slate-400">Tổng tài khoản</span>
              <Users className="h-4 w-4 text-cyan-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-cyan-400">1,248</div>
              <p className="text-[10px] text-slate-500 mt-1">45 giáo viên · 1,203 học sinh</p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-slate-850 bg-slate-900 shadow-lg text-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-slate-400">Trạng thái Database</span>
              <Database className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-400">ONLINE</div>
              <p className="text-[10px] text-slate-500 mt-1">Dung lượng: 124 MB · Backup: 3 giờ trước</p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-slate-850 bg-slate-900 shadow-lg text-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-slate-400">Yêu cầu sửa điểm</span>
              <Activity className="h-4 w-4 text-amber-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-amber-400">12</div>
              <p className="text-[10px] text-slate-500 mt-1">2 chờ phê duyệt · 10 hoàn thành</p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-slate-850 bg-slate-900 shadow-lg text-slate-100">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-slate-400">Hiệu năng API</span>
              <Activity className="h-4 w-4 text-rose-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-rose-400">99.9%</div>
              <p className="text-[10px] text-slate-500 mt-1">Phản hồi trung bình: 42ms</p>
            </CardContent>
          </Card>
        </div>

        {/* Administration Actions & Activity Logs */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Quick Actions (1/3 width) */}
          <Card className="rounded-xl border-slate-850 bg-slate-900 shadow-lg text-slate-100 h-fit">
            <CardHeader>
              <CardTitle className="text-sm font-bold">Thao tác quản trị</CardTitle>
              <CardDescription className="text-[11px] text-slate-400">Lối tắt truy cập nhanh các chức năng cấu hình hệ thống.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Button className="w-full justify-start gap-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white h-10 cursor-pointer">
                <UserPlus className="h-4 w-4" />
                <span>Thêm tài khoản mới</span>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3 rounded-lg border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 h-10 cursor-pointer">
                <Settings className="h-4 w-4 text-slate-400" />
                <span>Cấu hình hệ thống</span>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3 rounded-lg border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 h-10 cursor-pointer">
                <DownloadCloud className="h-4 w-4 text-slate-400" />
                <span>Xuất Backup cơ sở dữ liệu</span>
              </Button>
            </CardContent>
          </Card>

          {/* Activity Logs (2/3 width) */}
          <Card className="lg:col-span-2 rounded-xl border-slate-850 bg-slate-900 shadow-lg text-slate-100">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold">Hoạt động hệ thống</CardTitle>
                <CardDescription className="text-[11px] text-slate-400">Nhật ký truy cập và thay đổi cấu hình thời gian thực.</CardDescription>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-white rounded-full">
                <History className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-950 border-b border-slate-850">
                    <TableRow className="border-b border-slate-850 hover:bg-transparent">
                      <TableHead className="text-xs font-semibold text-slate-400 w-16 text-center">STT</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-400">Hành động</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-400">Tài khoản</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-400">IP truy cập</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-400 text-center w-28">Trạng thái</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-400 text-right w-20">Thời gian</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs text-slate-200 font-medium">
                    {mockLogs.map((log, i) => (
                      <TableRow key={log.id} className="border-b border-slate-850 hover:bg-slate-800/30 transition-all duration-200">
                        <TableCell className="text-center font-mono text-slate-500">{i + 1}</TableCell>
                        <TableCell className="font-semibold">{log.action}</TableCell>
                        <TableCell className="font-mono text-cyan-400">{log.user}</TableCell>
                        <TableCell className="font-mono text-slate-400">{log.ip}</TableCell>
                        <TableCell className="text-center">
                          {log.status === "Thành công" ? (
                            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/20">
                              {log.status}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-400 border border-rose-500/20">
                              {log.status}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono text-slate-400">{log.time}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
