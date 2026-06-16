"use client";

import * as React from "react";
import Image from "next/image";
import {
  LayoutDashboard,
  Users,
  FileCheck2,
  FileSpreadsheet,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

// Định nghĩa các Tab cho Giáo viên
export const TEACHER_TABS = [
  {
    id: "dashboard",
    name: "Tổng quan",
    icon: LayoutDashboard,
  },
  {
    id: "students",
    name: "Hồ sơ học sinh",
    icon: Users,
  },
  {
    id: "approvals",
    name: "Phê duyệt",
    icon: FileCheck2,
  },
  {
    id: "gradebook",
    name: "Sổ điểm",
    icon: FileSpreadsheet,
  },
] as const;

export type TeacherTabId = typeof TEACHER_TABS[number]["id"];

interface AppSidebarProps {
  activeTab: TeacherTabId;
  setActiveTab: (tab: TeacherTabId) => void;
}

export default function AppSidebar({ activeTab, setActiveTab }: AppSidebarProps) {
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-card">
      {/* Header Sidebar - Thay đổi Logo dựa trên trạng thái thu gọn */}
      <SidebarHeader className="flex h-16 items-center justify-center border-b border-border p-4">
        <div className="relative flex w-full items-center justify-center transition-all duration-300">
          {isCollapsed ? (
            <Image
              src="/image_logo.svg"
              alt="EduTranscript Icon"
              width={28}
              height={28}
              className="object-contain"
              priority
            />
          ) : (
            <div className="flex w-full items-center pl-2">
              <Image
                src="/web_logo.svg"
                alt="EduTranscript Logo"
                width={125}
                height={26}
                className="object-contain"
                priority
              />
            </div>
          )}
        </div>
      </SidebarHeader>

      {/* Danh sách các tab điều hướng */}
      <SidebarContent className="p-3">
        <SidebarMenu className="gap-1.5">
          {TEACHER_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <SidebarMenuItem key={tab.id}>
                <SidebarMenuButton
                  tooltip={tab.name}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[4px] px-3 py-2.5 transition-all duration-200 font-medium text-sm",
                    isActive
                      ? "bg-primary text-primary-foreground hover:bg-primary/95"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <Icon className={cn("h-[18px] w-[18px] shrink-0", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                  {!isCollapsed && <span className="truncate">{tab.name}</span>}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}
