"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, FileCheck2, CalendarDays, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { homeroomClassService } from "@/services";
import { HomeroomClass } from "@/types";
import { getSemesterViLabel } from "@/enums/semester";
import { Skeleton } from "@/components/ui/skeleton";

export default function TeacherBookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const [homeroom, setHomeroom] = React.useState<HomeroomClass | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    homeroomClassService
      .getHomeroomClass()
      .then((data: HomeroomClass) => {
        if (isMounted) {
          setHomeroom(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          console.error("Error fetching homeroom class:", err);
          const errorWithResponse = err as {
            response?: { data?: { message?: string } };
          };
          const message =
            errorWithResponse.response?.data?.message ||
            "Không thể tải thông tin lớp chủ nhiệm";
          setErrorMsg(message);
          setLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-1.5 w-1.5 rounded-full animate-pulse" />
            <Skeleton className="h-3.5 w-20 rounded" />
          </div>
          <Skeleton className="h-8 w-64 rounded" />
          <Skeleton className="h-4 w-80 rounded" />
        </div>
        <div className="border-b border-border -mx-4 md:-mx-6 lg:-mx-8 px-4 md:px-6 lg:px-8 py-3">
          <div className="flex space-x-6">
            <Skeleton className="h-5 w-32 rounded" />
            <Skeleton className="h-5 w-24 rounded" />
          </div>
        </div>
        <div className="space-y-4 mt-6">
          <Skeleton className="h-12 w-full rounded" />
          <Skeleton className="h-64 w-full rounded" />
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-card border border-border rounded-xl text-center max-w-lg mx-auto mt-12 space-y-4">
        <div className="p-3 bg-destructive/10 text-destructive rounded-full">
          <XCircle className="h-10 w-10" />
        </div>
        <h2 className="text-lg font-bold text-foreground">
          Không thể truy cập Sổ chủ nhiệm
        </h2>
        <p className="text-sm text-muted-foreground">{errorMsg}</p>
      </div>
    );
  }

  const currentYear = homeroom?.academic_year_name || "";
  const semesterLabel = homeroom
    ? getSemesterViLabel[homeroom.semester_name]
    : "";
  const currentClass = homeroom?.class_name || "";

  const subTabs = [
    {
      name: "Danh sách học sinh",
      href: "/teacher/teacher-book/manage-student",
      icon: Users,
    },
    {
      name: "Phê duyệt",
      href: "/teacher/teacher-book/approvals",
      icon: FileCheck2,
    },
  ];

  return (
    <div className="space-y-6">
      {/* CSS custom for active tab line transition */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes lineGrow {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .active-tab-line {
          animation: lineGrow 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          transform-origin: center;
        }
      `}} />

      {/* Global Class Header - Displayed ABOVE tabs */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="bg-primary/10 text-primary px-2.5 py-0.5 rounded-[4px] text-[10px] font-bold tracking-wider uppercase">
            Sổ chủ nhiệm
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] text-muted-foreground font-medium">Đang hoạt động</span>
        </div>
        <h1 className="text-2xl font-black text-foreground tracking-tight flex items-baseline gap-2">
          Sổ chủ nhiệm
          <span className="text-primary font-light text-lg">/ Lớp {currentClass}</span>
        </h1>
        <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground/60" />
          Niên khoá: <span className="font-semibold text-foreground">{currentYear}</span>
          <span className="text-muted-foreground/40">•</span>
          Kỳ học: <span className="font-semibold text-foreground">{semesterLabel}</span>
        </p>
      </div>


      {/* Horizontal Sub-tabs Navigation */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm -mx-4 md:-mx-6 lg:-mx-8 px-4 md:px-6 lg:px-8 pt-2 pb-0">
        <div className="flex space-x-6 overflow-x-auto scrollbar-none">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = pathname === tab.href;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "relative flex items-center gap-2 py-3 px-1 text-sm font-semibold transition-all duration-200 cursor-pointer select-none",
                  isActive
                    ? "text-primary font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} />
                <span>{tab.name}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-primary rounded-t-full active-tab-line" />
                )}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="animate-fade-in-up">{children}</div>
    </div>
  );
}
