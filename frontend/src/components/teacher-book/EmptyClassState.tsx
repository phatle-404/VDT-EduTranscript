"use client";

import { Upload, Download, UserPlus, Users } from "lucide-react";

interface EmptyClassStateProps {
  onAddStudent: () => void;
  onImportExcel: () => void;
  onDownloadTemplate: () => void;
}

export function EmptyClassState({
  onAddStudent,
  onImportExcel,
  onDownloadTemplate,
}: EmptyClassStateProps) {
  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="text-center max-w-xl mx-auto space-y-3 py-6">
        <div className="inline-flex p-4 bg-primary/10 text-primary rounded-full relative shadow-sm ring-4 ring-primary/5">
          <Users className="h-10 w-10 text-primary" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-black text-foreground tracking-tight sm:text-2xl">
            Lớp học chưa có học sinh
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed font-medium">
            Chào mừng giáo viên chủ nhiệm! Lớp học hiện tại của bạn chưa có danh
            sách học sinh. Vui lòng chọn một phương thức dưới đây để bắt đầu
            thêm học sinh và quản lý học bạ lớp.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          onClick={onAddStudent}
          className="group cursor-pointer rounded-sm border border-border bg-card p-6 shadow-sm hover:border-primary/45 hover:shadow-md active:scale-[0.99] transition-all duration-300 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="inline-flex p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-sm group-hover:scale-110 transition-transform duration-300">
              <UserPlus className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                Thêm thủ công
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                Nhập thông tin chi tiết từng học sinh trực tiếp vào biểu mẫu
                nhanh của hệ thống.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-bold text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            Bắt đầu ngay
            <span className="text-xs">→</span>
          </div>
        </div>

        <div
          onClick={onImportExcel}
          className="group cursor-pointer rounded-sm border border-border bg-card p-6 shadow-sm hover:border-primary/45 hover:shadow-md active:scale-[0.99] transition-all duration-300 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="inline-flex p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-sm group-hover:scale-110 transition-transform duration-300">
              <Upload className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                Nhập từ Excel
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                Tải lên file danh sách lớp (.xlsx) có sẵn để nhập nhanh toàn bộ
                học sinh cùng lúc.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-bold text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            Tải file lên
            <span className="text-xs">→</span>
          </div>
        </div>

        <div
          onClick={onDownloadTemplate}
          className="group cursor-pointer rounded-sm border border-border bg-card p-6 shadow-sm hover:border-primary/45 hover:shadow-md active:scale-[0.99] transition-all duration-300 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="inline-flex p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-sm group-hover:scale-110 transition-transform duration-300">
              <Download className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                Tải Excel mẫu
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                Tải về file Excel mẫu định dạng chuẩn để chuẩn bị thông tin danh
                sách học sinh.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-bold text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            Tải mẫu xuống
            <span className="text-xs">→</span>
          </div>
        </div>
      </div>
    </div>
  );
}
