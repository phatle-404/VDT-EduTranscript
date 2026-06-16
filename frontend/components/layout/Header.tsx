"use client";

import * as React from "react";
import { User, LogOut, ChevronDown, Bell } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

export default function Header() {
  // Mock dữ liệu giáo viên
  const teacherInfo = {
    name: "GV. Nguyễn Văn An",
    email: "an.nv@school.edu.vn",
    role: "Giáo viên Chủ nhiệm lớp 12A1",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces", // Đường dẫn ảnh thật chất lượng cao
  };

  const handleLogout = () => {
    // Logic đăng xuất thực tế sẽ xử lý ở đây
    console.log("Đăng xuất tài khoản");
    window.location.href = "/login";
  };

  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-border bg-card px-4 md:px-6">
      {/* Nút bật/tắt Sidebar bên trái */}
      <div className="flex items-center gap-3">
        <SidebarTrigger className="h-9 w-9 text-muted-foreground hover:bg-accent hover:text-accent-foreground" />
        <div className="hidden h-4 w-[1px] bg-border sm:block" />
        <span className="hidden font-medium text-xs text-muted-foreground sm:inline-block">
          Hệ thống Quản lý Sổ điểm Điện tử EduTranscript
        </span>
      </div>

      {/* Khu vực thông tin cá nhân và thông báo bên phải */}
      <div className="flex items-center gap-4">
        {/* Nút thông báo */}
        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9 rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-destructive" />
        </Button>

        <div className="h-6 w-[1px] bg-border" />

        {/* Dropdown Profile của Giáo viên */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full p-1 transition-all duration-200 hover:bg-accent focus:outline-none cursor-pointer">
            <Avatar className="h-8 w-8 border border-border">
              <AvatarImage src={teacherInfo.avatarUrl} alt={teacherInfo.name} />
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                AN
              </AvatarFallback>
            </Avatar>
            <div className="hidden flex-col items-start text-left sm:flex">
              <span className="font-semibold text-xs text-foreground leading-none">
                {teacherInfo.name}
              </span>
              <span className="mt-0.5 text-[10px] text-muted-foreground leading-none">
                {teacherInfo.role}
              </span>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-[4px] border border-border bg-card p-1 shadow-md">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-2 py-1.5 text-xs">
                <div className="flex flex-col">
                  <span className="font-bold text-foreground">{teacherInfo.name}</span>
                  <span className="text-[10px] text-muted-foreground font-normal mt-0.5">{teacherInfo.email}</span>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="bg-border my-1" />
            <DropdownMenuItem className="flex items-center gap-2 rounded-[2px] px-2 py-1.5 text-xs text-foreground hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground cursor-pointer">
              <User className="h-4 w-4 text-muted-foreground" />
              <span>Tài khoản cá nhân</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-border my-1" />
            <DropdownMenuItem
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-[2px] px-2 py-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Đăng xuất</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
