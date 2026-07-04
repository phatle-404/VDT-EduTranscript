"use client";

import * as React from "react";
import { Role } from "@/enums/role";
import { adminUserService } from "@/services/admin-user";
import type { AdminUser } from "@/types/admin";
import { AccountsFilterBar } from "./AccountsFilterBar";
import { AccountsTable } from "./AccountsTable";
import { AccountsPagination } from "./AccountsPagination";
import { AccountFormDialog } from "./AccountFormDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export function AccountsDataTable() {
  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [size, setSize] = React.useState(10);
  const [search, setSearch] = React.useState("");
  const [startDate, setStartDate] = React.useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = React.useState<Date | undefined>(undefined);
  const [role, setRole] = React.useState<Role | "">("");
  const [sortField, setSortField] = React.useState<
    "username" | "full_name" | "created_at" | null
  >(null);
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("asc");
  const [loading, setLoading] = React.useState(true);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AdminUser | null>(
    null,
  );
  const [deleting, setDeleting] = React.useState(false);
  const [refreshKey, setRefreshKey] = React.useState(0);

  const [tabCounts, setTabCounts] = React.useState({
    all: 0,
    admin: 0,
    teacher: 0,
    student: 0,
  });

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await adminUserService.getUsers({
          page_no: page,
          page_size: size,
          search: search || undefined,
          role: role || undefined,
          sort_by: sortField || undefined,
          sort_order: sortDir,
          start_date: startDate ? startDate.toISOString() : undefined,
          end_date: endDate ? endDate.toISOString() : undefined,
        });
        if (!cancelled) {
          setUsers(res.data);
          setTotal(res.pagination.total_items);
          setTotalPages(res.pagination.total_pages);
          setTabCounts({
            all: res.summary.total_all,
            admin: res.summary.total_admin,
            teacher: res.summary.total_teacher,
            student: res.summary.total_student,
          });
        }
      } catch {
        if (!cancelled) toast.error("Không thể tải danh sách tài khoản.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [page, size, search, role, sortField, sortDir, startDate, endDate, refreshKey]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSizeChange = (newSize: number) => {
    setSize(newSize);
    setPage(1);
  };

  const handleSort = (field: "username" | "full_name" | "created_at") => {
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
    setPage(1);
  };

  const handleAdd = () => {
    setEditingUser(null);
    setFormOpen(true);
  };

  const handleEdit = (user: AdminUser) => {
    setEditingUser(user);
    setFormOpen(true);
  };

  const handleDelete = (user: AdminUser) => {
    setDeleteTarget(user);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminUserService.deleteUser(deleteTarget.id);
      toast.success("Xóa tài khoản thành công!");
      setDeleteTarget(null);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error("Xóa tài khoản thất bại.");
    } finally {
      setDeleting(false);
    }
  };

  const roleTabs: Array<{ key: Role | ""; label: string; count: number }> = [
    { key: "", label: "Tất cả", count: tabCounts.all },
    { key: Role.ADMIN, label: "Quản trị viên", count: tabCounts.admin },
    { key: Role.TEACHER, label: "Giáo viên", count: tabCounts.teacher },
    { key: Role.STUDENT, label: "Học sinh", count: tabCounts.student },
  ];

  return (
    <div className="space-y-4">
      <Card className="rounded-sm border border-border bg-card shadow-none">
        <CardContent className="p-4 space-y-4">
          <AccountsFilterBar
            search={search}
            onSearchChange={handleSearch}
            onAdd={handleAdd}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={(d) => { setStartDate(d); setPage(1); }}
            onEndDateChange={(d) => { setEndDate(d); setPage(1); }}
          />
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      ) : (
        <Card className="rounded-sm border border-border bg-card shadow-none overflow-hidden animate-fade-in-up">
          {/* ── Role tabs ── */}
          <div className="border-b border-border bg-secondary/15 px-4 flex flex-nowrap gap-1 overflow-x-auto scrollbar-none">
            {roleTabs.map((t) => (
              <button
                key={t.key}
                onClick={() => { setRole(t.key as Role | ""); setPage(1); }}
                className={cn(
                  "px-4 py-3 text-xs font-semibold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
                  role === t.key
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold font-mono transition-colors",
                    role === t.key
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          <CardContent className="p-0">
            <AccountsTable
              users={users}
              sortField={sortField}
              sortDir={sortDir}
              onSort={handleSort}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
            <AccountsPagination
              page={page}
              totalPages={totalPages}
              total={total}
              size={size}
              onPageChange={setPage}
              onSizeChange={handleSizeChange}
            />
          </CardContent>
        </Card>
      )}

      <AccountFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editingUser}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
        }}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(isOpen: boolean) => !isOpen && setDeleteTarget(null)}
      >
        <AlertDialogContent className="rounded-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa tài khoản{" "}
              <strong>{deleteTarget?.username}</strong>? Hành động này không thể
              hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="rounded-sm">
              Hủy
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-sm"
            >
              {deleting ? "Đang xóa..." : "Xóa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
