"use client";

import * as React from "react";
import { ArrowUp, ArrowDown, ArrowUpDown, Pencil, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { getRoleBadge } from "@/enums/role";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import type { AdminUser } from "@/types/admin";

type SortField = "username" | "full_name" | "created_at";

interface AccountsTableProps {
  users: AdminUser[];
  sortField: SortField | null;
  sortDir: "asc" | "desc";
  onSort: (field: SortField) => void;
  onEdit: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
}

function getDetails(user: AdminUser): string {
  if (
    user.role === "STUDENT" &&
    user.detail_info &&
    "class_name" in user.detail_info
  ) {
    return user.detail_info.class_name || "Chưa phân lớp";
  }
  if (
    user.role === "TEACHER" &&
    user.detail_info &&
    "subject_name" in user.detail_info
  ) {
    const parts: string[] = [];
    if (user.detail_info.subject_name)
      parts.push(user.detail_info.subject_name);
    if (
      user.detail_info.grade_levels &&
      user.detail_info.grade_levels.length > 0
    ) {
      parts.push(`Khối ${user.detail_info.grade_levels.join(", ")}`);
    }
    return parts.length > 0 ? parts.join(" - ") : "Chưa phân công";
  }
  return "-";
}

export function AccountsTable({
  users,
  sortField,
  sortDir,
  onSort,
  onEdit,
  onDelete,
}: AccountsTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table className="border-collapse">
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent border-b border-border">
            <TableHead className="w-[60px] text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
              STT
            </TableHead>
            <TableHead
              className="w-[180px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 cursor-pointer hover:bg-secondary transition-colors select-none text-center"
              onClick={() => onSort("username")}
            >
              <div className="flex items-center gap-1.5 justify-center">
                Tên đăng nhập
                {sortField === "username" ? (
                  sortDir === "asc" ? (
                    <ArrowUp className="h-3 w-3 text-primary" />
                  ) : (
                    <ArrowDown className="h-3 w-3 text-primary" />
                  )
                ) : (
                  <ArrowUpDown className="h-3 w-3 text-muted-foreground opacity-40" />
                )}
              </div>
            </TableHead>
            <TableHead
              className="w-[220px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 cursor-pointer hover:bg-secondary transition-colors select-none text-center"
              onClick={() => onSort("full_name")}
            >
              <div className="flex items-center gap-1.5 justify-center">
                Họ và tên
                {sortField === "full_name" ? (
                  sortDir === "asc" ? (
                    <ArrowUp className="h-3 w-3 text-primary" />
                  ) : (
                    <ArrowDown className="h-3 w-3 text-primary" />
                  )
                ) : (
                  <ArrowUpDown className="h-3 w-3 text-muted-foreground opacity-40" />
                )}
              </div>
            </TableHead>
            <TableHead className="w-[120px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center">
              Vai trò
            </TableHead>
            <TableHead className="text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center">
              Chi tiết
            </TableHead>
            <TableHead
              className="w-[140px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 cursor-pointer hover:bg-secondary transition-colors select-none text-center"
              onClick={() => onSort("created_at")}
            >
              <div className="flex items-center gap-1.5 justify-center">
                <span className="tabular-nums">Ngày tạo</span>
                {sortField === "created_at" ? (
                  sortDir === "asc" ? (
                    <ArrowUp className="h-3 w-3 text-primary" />
                  ) : (
                    <ArrowDown className="h-3 w-3 text-primary" />
                  )
                ) : (
                  <ArrowUpDown className="h-3 w-3 text-muted-foreground opacity-40" />
                )}
              </div>
            </TableHead>
            <TableHead className="w-[140px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center">
              <span className="tabular-nums">Cập nhật</span>
            </TableHead>
            <TableHead className="w-[100px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center">
              Thao tác
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="text-xs text-foreground">
          {users.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={8}
                className="h-24 text-center text-xs text-muted-foreground"
              >
                Không tìm thấy tài khoản nào.
              </TableCell>
            </TableRow>
          ) : (
            users.map((user, index) => (
              <TableRow
                key={user.id}
                className="hover:bg-muted/50 border-b border-border transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
              >
                <TableCell className="text-center font-mono text-muted-foreground font-medium text-xs">
                  {index + 1}
                </TableCell>
                <TableCell className="font-mono text-[11px] text-primary font-bold">
                  {user.username}
                </TableCell>
                <TableCell className="font-bold text-foreground text-xs">
                  {user.full_name}
                </TableCell>
                <TableCell className="align-middle">
                  {getRoleBadge(user.role)}
                </TableCell>
                <TableCell className="font-medium text-muted-foreground text-xs">
                  {getDetails(user)}
                </TableCell>
                <TableCell className="font-medium text-muted-foreground tabular-nums text-xs">
                  {user.created_at
                    ? format(new Date(user.created_at), "dd/MM/yyyy HH:mm", { locale: vi })
                    : "-"}
                </TableCell>
                <TableCell className="font-medium text-muted-foreground tabular-nums text-xs">
                  {user.updated_at
                    ? format(new Date(user.updated_at), "dd/MM/yyyy HH:mm", { locale: vi })
                    : "-"}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 hover:bg-accent rounded-sm cursor-pointer"
                      onClick={() => onEdit(user)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-sm cursor-pointer"
                      onClick={() => onDelete(user)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
