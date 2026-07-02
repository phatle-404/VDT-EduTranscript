"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  User,
  MapPin,
  Users as UsersIcon,
  Phone,
  Calendar as CalendarIcon,
  Home,
  Tag,
} from "lucide-react";
import { StudentDetail } from "@/types";
import { getGenderLabel } from "@/enums/gender";
import { getEthnicityLabel } from "@/enums/ethnicity";

interface StudentDetailViewProps {
  student: StudentDetail;
  activeTab?: "general" | "family";
  isDialog?: boolean;
}

export default function StudentDetailView({
  student,
  activeTab = "general",
  isDialog = false,
}: StudentDetailViewProps) {
  const generalInfoBlock = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
      {/* Cột trái: Thông tin cá nhân */}
      <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <User className="h-4.5 w-4.5 text-primary" />
          <h3 className="text-sm font-bold text-foreground">
            Thông tin cá nhân
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Họ và tên
            </span>
            <p className="font-bold text-foreground text-sm">
              {student.full_name}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Mã học sinh
            </span>
            <p className="font-mono font-bold text-primary text-sm">
              {student.student_code}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Giới tính
            </span>
            <p className="font-semibold text-foreground">
              {getGenderLabel(student.gender)}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Ngày sinh
            </span>
            <p className="font-semibold text-foreground">
              {student.date_of_birth
                ? format(new Date(student.date_of_birth), "dd/MM/yyyy")
                : "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Dân tộc
            </span>
            <p className="font-semibold text-foreground">
              {getEthnicityLabel(student.ethnicity) || "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Số CCCD / Định danh
            </span>
            <p className="font-mono font-semibold text-foreground">
              {student.national_id || "—"}
            </p>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Số điện thoại học sinh
            </span>
            <p className="font-mono font-semibold text-foreground">
              {student.phone || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Cột phải: Địa chỉ thường trú */}
      <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <MapPin className="h-4.5 w-4.5 text-primary" />
          <h3 className="text-sm font-bold text-foreground">
            Địa chỉ thường trú
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Tỉnh / Thành phố
            </span>
            <p className="font-semibold text-foreground">
              {student.province || "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Phường / Xã
            </span>
            <p className="font-semibold text-foreground">
              {student.ward || "—"}
            </p>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Địa chỉ chi tiết
            </span>
            <p className="font-semibold text-foreground">
              {student.street || "—"}
            </p>
          </div>

          <div className="space-y-1 sm:col-span-2 border-t border-border/50 pt-4 mt-2">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Home className="h-3 w-3 text-muted-foreground" />
              Địa chỉ đầy đủ
            </span>
            <p className="font-medium text-foreground leading-relaxed">
              {[student.street, student.ward, student.province]
                .filter(Boolean)
                .join(", ") || "Chưa có thông tin địa chỉ đầy đủ."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const familyInfoBlock = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
      {/* Cột trái: Phụ huynh / Người giám hộ */}
      <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <UsersIcon className="h-4.5 w-4.5 text-primary" />
          <h3 className="text-sm font-bold text-foreground">
            Phụ huynh / Người giám hộ
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Họ và tên phụ huynh
            </span>
            <p className="font-bold text-foreground text-sm">
              {student.parent_name || "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Phone className="h-3 w-3" />
              SĐT phụ huynh
            </span>
            <p className="font-mono font-bold text-foreground text-sm tracking-wider">
              {student.parent_phone || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Cột phải: Thông tin nhập học */}
      <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <CalendarIcon className="h-4.5 w-4.5 text-primary" />
          <h3 className="text-sm font-bold text-foreground">
            Thông tin nhập học & Lớp học
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Tag className="h-3 w-3" />
              Ngày nhập học
            </span>
            <p className="font-semibold text-foreground">
              {student.enrolled_date
                ? format(new Date(student.enrolled_date), "dd/MM/yyyy")
                : "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Ngày kết thúc
            </span>
            <p className="font-semibold text-foreground">
              {student.end_date
                ? format(new Date(student.end_date), "dd/MM/yyyy")
                : "Chưa kết thúc (Đang học)"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  if (isDialog) {
    return (
      <div className="space-y-6">
        {generalInfoBlock}
        {familyInfoBlock}
      </div>
    );
  }

  return activeTab === "general" ? generalInfoBlock : familyInfoBlock;
}
