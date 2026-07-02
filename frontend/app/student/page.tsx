"use client";

import * as React from "react";
import Header from "@/components/layout/Header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { GraduationCap, Award, BookOpen, Clock, Heart } from "lucide-react";

export default function StudentPage() {
  // Mock dữ liệu điểm số môn học của học sinh
  const mockSubjectGrades = [
    {
      code: "TOAN",
      name: "Toán học",
      oral: [9, 8],
      test15m: [8.5],
      midterm: 9.0,
      final: 9.5,
      avg: 9.2,
    },
    {
      code: "VLY",
      name: "Vật lý",
      oral: [8],
      test15m: [7.5],
      midterm: 8.0,
      final: 8.5,
      avg: 8.1,
    },
    {
      code: "HOA",
      name: "Hóa học",
      oral: [10, 9],
      test15m: [9.0],
      midterm: 9.5,
      final: 9.0,
      avg: 9.2,
    },
    {
      code: "VAN",
      name: "Ngữ văn",
      oral: [7, 8],
      test15m: [8.0],
      midterm: 7.5,
      final: 8.0,
      avg: 7.8,
    },
    {
      code: "ANH",
      name: "Tiếng Anh",
      oral: [9],
      test15m: [8.0],
      midterm: 8.5,
      final: 9.0,
      avg: 8.7,
    },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <Header />
      </div>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 lg:p-10 max-w-7xl w-full mx-auto space-y-8 animate-in fade-in duration-300">
        {/* Welcome Section */}
        <div className="rounded-2xl bg-linear-to-r from-emerald-700 via-teal-700 to-emerald-850 p-6 sm:p-8 shadow-lg relative overflow-hidden text-white">
          <div className="relative z-10 space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-blue-200 border border-white/10">
              <GraduationCap className="h-3.5 w-3.5" />
              Góc Học Tập Học Sinh
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Sổ điểm cá nhân của bạn
            </h1>
            <p className="text-sm text-blue-100 max-w-xl">
              Theo dõi kết quả học tập, điểm số chi tiết các môn học và rèn
              luyện của bản thân qua từng học kỳ.
            </p>
          </div>
          <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 pointer-events-none select-none bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.2)_0,transparent_70%)]" />
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-slate-500">
                Lớp học hiện tại
              </span>
              <BookOpen className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-extrabold text-blue-600">
                Lớp 12A1
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                Giáo viên chủ nhiệm: Nguyễn Văn An
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-slate-500">
                Điểm trung bình (GPA)
              </span>
              <Award className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-extrabold text-emerald-600 font-mono">
                8.7
              </div>
              <p className="text-[10px] text-emerald-600 font-semibold mt-1">
                Học lực: Giỏi
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-slate-500">
                Hạnh kiểm
              </span>
              <Heart className="h-4 w-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-extrabold text-rose-600">Tốt</div>
              <p className="text-[10px] text-slate-500 mt-1">
                Học kỳ I năm học 2025-2026
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-slate-500">
                Nghỉ học có phép
              </span>
              <Clock className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-extrabold text-amber-600 font-mono">
                0 / 0
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                Không có ngày nghỉ không phép
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Grades Table */}
        <Card className="rounded-xl border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold">
              Bảng điểm Học Kỳ I
            </CardTitle>
            <CardDescription className="text-[11px] text-slate-500">
              Báo cáo điểm chi tiết học kỳ I năm học 2025-2026.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table className="min-w-[700px]">
              <TableHeader className="bg-slate-50 border-b border-slate-200">
                <TableRow className="border-b border-slate-200 hover:bg-transparent">
                  <TableHead className="text-xs font-bold text-slate-700 w-16 text-center">
                    STT
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700">
                    Môn học
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 text-center w-36">
                    Điểm miệng (Hệ số 1)
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 text-center w-36">
                    Điểm 15 phút (Hệ số 1)
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 text-center w-32">
                    Giữa kỳ (Hệ số 2)
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 text-center w-32">
                    Cuối kỳ (Hệ số 3)
                  </TableHead>
                  <TableHead className="text-xs font-bold text-blue-600 text-center w-28 bg-blue-50/30">
                    Trung bình
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs text-slate-800 font-medium">
                {mockSubjectGrades.map((subject, i) => (
                  <TableRow
                    key={subject.code}
                    className="border-b border-slate-200 hover:bg-slate-50/50 transition-all duration-200"
                  >
                    <TableCell className="text-center font-mono text-slate-400">
                      {i + 1}
                    </TableCell>
                    <TableCell className="font-bold text-slate-900">
                      {subject.name}
                    </TableCell>
                    <TableCell className="text-center font-mono">
                      <span className="inline-flex gap-1">
                        {subject.oral.map((grade, idx) => (
                          <span
                            key={idx}
                            className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold"
                          >
                            {grade}
                          </span>
                        ))}
                      </span>
                    </TableCell>
                    <TableCell className="text-center font-mono">
                      <span className="inline-flex gap-1">
                        {subject.test15m.map((grade, idx) => (
                          <span
                            key={idx}
                            className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-semibold"
                          >
                            {grade}
                          </span>
                        ))}
                      </span>
                    </TableCell>
                    <TableCell className="text-center font-mono font-semibold text-slate-700">
                      {subject.midterm.toFixed(1)}
                    </TableCell>
                    <TableCell className="text-center font-mono font-semibold text-slate-700">
                      {subject.final.toFixed(1)}
                    </TableCell>
                    <TableCell className="text-center font-mono font-bold text-blue-600 bg-blue-50/20">
                      {subject.avg.toFixed(1)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
