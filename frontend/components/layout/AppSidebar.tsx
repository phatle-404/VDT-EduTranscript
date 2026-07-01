"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, FileSpreadsheet } from "lucide-react";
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

// Định nghĩa các Tab cho Giáo viên với href tương ứng
export const TEACHER_TABS = [
  {
    id: "dashboard",
    name: "Tổng quan",
    icon: LayoutDashboard,
    href: "/teacher",
    exact: true, // Chỉ active khi pathname === href chính xác
  },
  {
    id: "manage-class",
    name: "Sổ chủ nhiệm",
    icon: Users,
    href: "/teacher/teacher-book",
    exact: false,
  },
  {
    id: "gradebook",
    name: "Sổ điểm",
    icon: FileSpreadsheet,
    href: "/teacher/gradebook",
    exact: false,
  },
] as const;

export type TeacherTabId = (typeof TEACHER_TABS)[number]["id"];

export default function AppSidebar() {
  const { state } = useSidebar();
  const pathname = usePathname();
  const isCollapsed = state === "collapsed";

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) setMounted(true);
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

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
            <div className="flex w-full items-center pl-2 justify-between">
              <Image
                src="/web_logo.svg"
                alt="EduTranscript Logo"
                width={125}
                height={26}
                className="object-contain"
                priority
              />
              <span className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-black tracking-wider uppercase px-2 py-0.5 rounded mr-2 select-none">
                GV
              </span>
            </div>
          )}
        </div>
      </SidebarHeader>

      {/* Danh sách các tab điều hướng */}
      <SidebarContent className="p-3">
        <SidebarMenu className="gap-1.5">
          {TEACHER_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href, tab.exact);

            return (
              <SidebarMenuItem key={tab.id}>
                <SidebarMenuButton
                  tooltip={mounted ? tab.name : undefined}
                  render={<Link href={tab.href} />}
                  className={cn(
                    "flex w-full items-center gap-3 rounded px-3 py-2.5 transition-all duration-200 font-medium text-sm",
                    active
                      ? "bg-primary text-primary-foreground hover:bg-primary/95"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px] shrink-0",
                      active
                        ? "text-primary-foreground"
                        : "text-muted-foreground",
                    )}
                  />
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
