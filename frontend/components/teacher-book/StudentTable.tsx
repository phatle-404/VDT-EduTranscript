"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, ArrowUpDown, SortAsc, SortDesc } from "lucide-react";
import { StudentInClass } from "@/types";
import { getGenderLabel } from "@/enums/gender";
import { getEthnicityLabel } from "@/enums/ethnicity";
import { getClassStudentStatusBadge } from "@/enums/class-student-statuses";
import { cn } from "@/lib/utils";
import Link from "next/link";

function getInitials(name: string): string {
  const words = name.trim().split(" ");
  const last = words[words.length - 1] ?? "";
  const secondLast = words[words.length - 2] ?? "";
  return `${secondLast[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

function SortIconDisplay({
  field,
  sortField,
  sortDir,
}: {
  field: "student_code" | "full_name";
  sortField: "student_code" | "full_name";
  sortDir: "asc" | "desc";
}) {
  if (sortField !== field)
    return (
      <ArrowUpDown className="h-3 w-3 text-muted-foreground/40 group-hover:text-muted-foreground/70" />
    );
  return sortDir === "asc" ? (
    <SortAsc className="h-3 w-3 text-primary animate-pulse" />
  ) : (
    <SortDesc className="h-3 w-3 text-primary animate-pulse" />
  );
}

function TableRowSkeleton() {
  return (
    <TableRow className="border-b border-border bg-card">
      <TableCell className="text-center">
        <Skeleton className="h-4 w-4 mx-auto rounded-sm" />
      </TableCell>
      <TableCell className="text-center">
        <Skeleton className="h-4 w-4 mx-auto rounded-sm" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-4 w-24 rounded-sm" />
      </TableCell>
      <TableCell className="py-2.5">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-8 w-8 rounded-md shrink-0" />
          <div className="flex-1 max-w-[120px]">
            <Skeleton className="h-3.5 w-full rounded-sm" />
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Skeleton className="h-4 w-10 rounded-sm" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-4 w-12 rounded-sm" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-4 w-12 rounded-sm" />
      </TableCell>
      <TableCell className="py-2.5">
        <div className="space-y-1.5 max-w-[140px]">
          <Skeleton className="h-3.5 w-full rounded-sm" />
          <Skeleton className="h-2.5 w-2/3 rounded-sm" />
        </div>
      </TableCell>
      <TableCell>
        <Skeleton className="h-5 w-20 rounded-sm" />
      </TableCell>
    </TableRow>
  );
}

interface StudentTableProps {
  students: StudentInClass[];
  isLoading: boolean;
  selectedIds: number[];
  pageSize: number;
  startIdx: number;
  sortField: "student_code" | "full_name";
  sortDir: "asc" | "desc";
  onSelectStudent: (id: number) => void;
  onSelectAll: () => void;
  isAllSelected: boolean;
  onSort: (field: "student_code" | "full_name") => void;
}

export function StudentTable({
  students,
  isLoading,
  selectedIds,
  pageSize,
  startIdx,
  sortField,
  sortDir,
  onSelectStudent,
  onSelectAll,
  isAllSelected,
  onSort,
}: StudentTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[720px] border-collapse">
        <TableHeader className="bg-secondary/20">
          <TableRow className="border-b border-border">
            <TableHead className="w-12 text-center py-3">
              <div className="flex items-center justify-center">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={onSelectAll}
                />
              </div>
            </TableHead>
            <TableHead className="w-12 text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
              STT
            </TableHead>
            <TableHead
              className="w-36 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 cursor-pointer select-none group hover:bg-accent transition-colors"
              onClick={() => onSort("student_code")}
            >
              <span className="flex items-center gap-1">
                Mã học sinh
                <SortIconDisplay
                  field="student_code"
                  sortField={sortField}
                  sortDir={sortDir}
                />
              </span>
            </TableHead>
            <TableHead
              className="text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 cursor-pointer select-none group hover:bg-accent transition-colors"
              onClick={() => onSort("full_name")}
            >
              <span className="flex items-center gap-1">
                Họ và tên
                <SortIconDisplay
                  field="full_name"
                  sortField={sortField}
                  sortDir={sortDir}
                />
              </span>
            </TableHead>
            <TableHead className="w-24 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
              Giới tính
            </TableHead>
            <TableHead className="w-24 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
              Ngày sinh
            </TableHead>
            <TableHead className="w-24 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
              Dân tộc
            </TableHead>
            <TableHead className="w-56 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
              Thông tin Phụ huynh
            </TableHead>
            <TableHead className="w-32 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
              Trạng thái lớp
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="text-xs text-foreground [&_tr]:text-foreground">
          {isLoading ? (
            Array.from({ length: pageSize }).map((_, i) => (
              <TableRowSkeleton key={i} />
            ))
          ) : students.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="h-48 text-center bg-card">
                <div className="flex flex-col items-center gap-2.5 text-muted-foreground py-6">
                  <Users className="h-10 w-10 text-muted-foreground/30" />
                  <p className="text-sm font-semibold">
                    Không tìm thấy học sinh
                  </p>
                  <p className="text-xs">
                    Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm
                  </p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            students.map((student, idx) => {
              const isSelected = selectedIds.includes(student.class_student_id);
              return (
                <TableRow
                  key={student.class_student_id}
                  className={cn(
                    "border-b border-border transition-all duration-200 hover-spotlight",
                    isSelected ? "bg-accent/40" : "hover:bg-accent/30",
                  )}
                >
                  <TableCell className="text-center py-2.5">
                    <div className="flex items-center justify-center">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() =>
                          onSelectStudent(student.class_student_id)
                        }
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-mono text-muted-foreground font-medium text-xs">
                    {startIdx + idx + 1}
                  </TableCell>
                  <TableCell className="font-mono text-[11px] text-primary font-bold">
                    {student.student_code}
                  </TableCell>
                  <TableCell className="py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        size="default"
                        className="rounded-md after:rounded-md border border-border/50 shrink-0 shadow-sm"
                      >
                        <AvatarImage
                          src={student.avatar?.image_url ?? undefined}
                          className="rounded-md"
                        />
                        <AvatarFallback className="rounded-md text-[10px] font-bold bg-primary/10 text-primary">
                          {getInitials(student.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <Link
                          href={`/teacher/teacher-book/manage-student/${student.class_student_id}`}
                          className="font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline transition-colors cursor-pointer truncate block"
                        >
                          {student.full_name}
                        </Link>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    {getGenderLabel(student.gender)}
                  </TableCell>
                  <TableCell className="font-medium">
                    {student.date_of_birth
                      ? new Date(student.date_of_birth).toLocaleDateString(
                          "vi-VN",
                        )
                      : "—"}
                  </TableCell>
                  <TableCell className="font-medium">
                    {getEthnicityLabel(student.ethnicity) || "—"}
                  </TableCell>
                  <TableCell className="py-2.5">
                    <p className="font-semibold text-foreground">
                      {student.parent_name || "—"}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                      {student.parent_phone || "—"}
                    </p>
                  </TableCell>
                  <TableCell>
                    {getClassStudentStatusBadge(student.class_student_status)}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export function PaginationFooter({
  currentPage,
  totalPages,
  totalStudents,
  startIdx,
  endIdx,
  pageSize,
  pageRange,
  onPageChange,
  onPageSizeChange,
}: {
  currentPage: number;
  totalPages: number;
  totalStudents: number;
  startIdx: number;
  endIdx: number;
  pageSize: number;
  pageRange: (number | "ellipsis")[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3.5 border-t border-border bg-card flex-wrap gap-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <span>
          Hiển thị{" "}
          <span className="font-semibold text-foreground font-mono">
            {totalStudents === 0 ? 0 : startIdx + 1}
          </span>
          {" – "}
          <span className="font-semibold text-foreground font-mono">
            {endIdx}
          </span>
          {" / "}
          <span className="font-semibold text-foreground font-mono">
            {totalStudents}
          </span>
          {" học sinh"}
        </span>
        <Select
          value={String(pageSize)}
          onValueChange={(v) => {
            if (v) {
              onPageSizeChange(Number(v));
            }
          }}
        >
          <SelectTrigger
            className="w-16 rounded-sm border-border bg-background hover:bg-secondary h-7 text-xs font-semibold focus:ring-1 focus:ring-ring/50 transition-all cursor-pointer"
            aria-label="Kích thước trang"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[5, 10, 20, 50].map((n) => (
              <SelectItem key={n} value={String(n)} className="text-xs">
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span>dòng / trang</span>
      </div>

      <Pagination className="w-auto mx-0 justify-end">
        <PaginationContent className="gap-1">
          <PaginationItem>
            <PaginationPrevious
              text="Trước"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                if (currentPage > 1) onPageChange(currentPage - 1);
              }}
              className={cn(
                "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                currentPage === 1 ? "pointer-events-none opacity-40" : "",
              )}
            />
          </PaginationItem>
          {pageRange.map((page, i) =>
            page === "ellipsis" ? (
              <PaginationItem key={`ellipsis-${i}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={page}>
                <PaginationLink
                  href="#"
                  isActive={page === currentPage}
                  onClick={(e) => {
                    e.preventDefault();
                    onPageChange(page as number);
                  }}
                  className={cn(
                    "rounded-sm w-8 h-8 text-xs font-bold font-mono border active:scale-[0.95] transition-all cursor-pointer",
                    page === currentPage
                      ? "bg-primary text-primary-foreground border-primary font-bold"
                      : "border-border bg-card hover:bg-secondary text-foreground",
                  )}
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            ),
          )}
          <PaginationItem>
            <PaginationNext
              text="Sau"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                if (currentPage < totalPages) onPageChange(currentPage + 1);
              }}
              className={cn(
                "rounded-sm text-xs font-semibold px-2.5 h-8 border border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer",
                currentPage === totalPages
                  ? "pointer-events-none opacity-40"
                  : "",
              )}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
