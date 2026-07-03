"use client";

import * as React from "react";
import { Pencil, Trash2, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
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
import type { AdminUser } from "@/types/admin";

interface AccountsTableProps {
  users: AdminUser[];
  sortField: "username" | "full_name" | null;
  sortDir: "asc" | "desc";
  onSort: (field: "username" | "full_name") => void;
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
            <TableHead className="w-[60px] text-center text-xs font-bold text-foreground">
              STT
            </TableHead>
            <TableHead
              className="w-[180px] text-xs font-bold text-foreground cursor-pointer hover:bg-secondary transition-colors select-none text-center"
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
              className="w-[220px] text-xs font-bold text-foreground cursor-pointer hover:bg-secondary transition-colors select-none text-center"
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
            <TableHead className="w-[120px] text-xs font-bold text-foreground text-center">
              Vai trò
            </TableHead>
            <TableHead className="text-xs font-bold text-foreground text-center">
              Chi tiết
            </TableHead>
            <TableHead className="w-[100px] text-xs font-bold text-foreground text-center">
              Thao tác
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="h-24 text-center text-sm text-muted-foreground"
              >
                Không tìm thấy tài khoản nào.
              </TableCell>
            </TableRow>
          ) : (
            users.map((user, index) => (
              <TableRow
                key={user.id}
                className="hover:bg-muted/30 border-b border-border"
              >
                <TableCell className="text-center text-sm text-muted-foreground font-mono">
                  {index + 1}
                </TableCell>
                <TableCell className="text-sm font-mono text-foreground font-semibold">
                  {user.username}
                </TableCell>
                <TableCell className="text-sm font-medium text-foreground">
                  {user.full_name}
                </TableCell>
                <TableCell className="align-middle">
                  {getRoleBadge(user.role)}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {getDetails(user)}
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
