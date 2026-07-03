"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { SidebarProvider } from "@/components/ui/sidebar";
import AdminSidebar from "@/components/admin/AdminSidebar";
import Header from "@/components/layout/Header";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const getHeaderInfo = () => {
    if (pathname.startsWith("/admin/accounts")) {
      return {
        title: "Danh sách tài khoản",
        description:
          "Quản lý thông tin tài khoản giáo viên, học sinh và phân quyền hệ thống",
      };
    }
    if (pathname.startsWith("/admin/class-config")) {
      return {
        title: "Cấu hình môn & Phân công",
        description:
          "Thiết lập danh sách môn học cho từng lớp và phân công giáo viên phụ trách",
      };
    }
    return null;
  };

  const headerInfo = getHeaderInfo();

  if (!headerInfo) {
    return (
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-background font-sans">
          <AdminSidebar />
          <div className="flex flex-1 flex-col min-w-0">
            <Header />
            <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto max-w-[1400px] w-full mx-auto">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background font-sans">
        <AdminSidebar />
        <div className="flex flex-1 flex-col min-w-0">
          <Header />
          <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto max-w-[1400px] w-full mx-auto space-y-6">
            <div className="space-y-0.5">
              <h1 className="text-xl font-bold text-foreground tracking-tight">
                {headerInfo.title}
              </h1>
              <p className="text-xs text-muted-foreground">
                {headerInfo.description}
              </p>
            </div>

            <div className="animate-fade-in-up">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
