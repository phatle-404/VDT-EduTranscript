"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Save, Loader2, AlertCircle, Search } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { adminSubjectService } from "@/services/admin-subject";
import { adminYearSubjectService } from "@/services/admin-year-subject";
import type { SubjectType, YearSubjectItem } from "@/types/admin";
import { EvaluationType } from "@/enums/evaluation-type";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { UnsavedWarning } from "@/components/gradebook/UnsavedWarning";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type SubjectRow = YearSubjectItem & {
  _tempId?: string;
  _isNew?: boolean;
  _isDirty?: boolean;
  _toggling?: boolean;
};

type FilterTab = "ALL" | SubjectType | EvaluationType;

interface SubjectConfigTabProps {
  academicYearId?: number;
}

export function SubjectConfigTab({ academicYearId }: SubjectConfigTabProps) {
  const router = useRouter();
  const [rows, setRows] = React.useState<SubjectRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [selectedKeys, setSelectedKeys] = React.useState<Set<string | number>>(
    new Set(),
  );
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = React.useState(false);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeFilter, setActiveFilter] = React.useState<FilterTab>("ALL");
  const [tabCounts, setTabCounts] = React.useState({
    total_all: 0,
    total_score: 0,
    total_remark: 0,
    total_core: 0,
    total_secondary: 0,
  });

  const filteredRows = React.useMemo(() => {
    return rows.filter((row) => {
      const matchSearch =
        !searchQuery ||
        row.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.subject_code.toLowerCase().includes(searchQuery.toLowerCase());

      let matchFilter = true;
      if (activeFilter === "CORE") {
        matchFilter = row.subject_type === "CORE";
      } else if (activeFilter === "SECONDARY") {
        matchFilter = row.subject_type === "SECONDARY";
      } else if (activeFilter === EvaluationType.SCORE) {
        matchFilter = row.evaluation_type === EvaluationType.SCORE;
      } else if (activeFilter === EvaluationType.REMARK) {
        matchFilter = row.evaluation_type === EvaluationType.REMARK;
      }

      return matchSearch && matchFilter;
    });
  }, [rows, searchQuery, activeFilter]);

  // Load data when academicYearId changes
  React.useEffect(() => {
    let isCancelled = false;

    (async () => {
      if (!academicYearId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res =
          await adminYearSubjectService.getYearSubjects(academicYearId);
        const mapped: SubjectRow[] = res.subjects.map((s) => ({
          ...s,
        }));
        setRows(mapped);
        setTabCounts({
          total_all: mapped.length,
          total_score: mapped.filter(
            (r) => r.evaluation_type === EvaluationType.SCORE,
          ).length,
          total_remark: mapped.filter(
            (r) => r.evaluation_type === EvaluationType.REMARK,
          ).length,
          total_core: mapped.filter((r) => r.subject_type === "CORE").length,
          total_secondary: mapped.filter((r) => r.subject_type === "SECONDARY")
            .length,
        });
      } catch {
        toast.error("Không thể tải danh mục môn học.");
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [academicYearId]);

  // Function to fetch and set data (can be called from event handlers)
  const fetchData = async () => {
    if (!academicYearId) return;
    try {
      const res = await adminYearSubjectService.getYearSubjects(academicYearId);
      const mapped: SubjectRow[] = res.subjects.map((s) => ({
        ...s,
      }));
      setRows(mapped);
      setTabCounts({
        total_all: mapped.length,
        total_score: mapped.filter(
          (r) => r.evaluation_type === EvaluationType.SCORE,
        ).length,
        total_remark: mapped.filter(
          (r) => r.evaluation_type === EvaluationType.REMARK,
        ).length,
        total_core: mapped.filter((r) => r.subject_type === "CORE").length,
        total_secondary: mapped.filter((r) => r.subject_type === "SECONDARY")
          .length,
      });
    } catch {
      toast.error("Không thể tải danh mục môn học.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActivate = async (row: SubjectRow) => {
    if (!academicYearId) return;
    if (row._toggling) return;
    const newActive = row.is_active;

    // Optimistic update
    setRows((prev) =>
      prev.map((r) =>
        r.subject_id === row.subject_id
          ? { ...r, is_active: newActive, _toggling: true }
          : r,
      ),
    );

    try {
      if (newActive) {
        await adminYearSubjectService.activateYearSubject(
          academicYearId,
          row.subject_id,
        );
      } else if (row.school_year_subject_id) {
        await adminYearSubjectService.deactivateYearSubject(
          row.school_year_subject_id,
        );
      }
      // Reload to get proper school_year_subject_id
      await fetchData();
      if (newActive) {
        toast.success("Đã kích hoạt môn học.");
      } else {
        toast.success("Đã hủy kích hoạt môn học.");
      }
    } catch {
      // Revert
      setRows((prev) =>
        prev.map((r) =>
          r.subject_id === row.subject_id
            ? { ...r, is_active: !newActive, _toggling: false }
            : r,
        ),
      );
      if (!newActive) {
        toast.error(
          "Không thể hủy kích hoạt: môn học đang có phân công hoặc điểm.",
        );
      } else {
        toast.error("Không thể kích hoạt môn học.");
      }
    }
  };

  const handleToggleSelectRow = (key: string | number) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allKeys = filteredRows.map((r) => r.subject_id);
      setSelectedKeys(new Set(allKeys));
    } else {
      setSelectedKeys(new Set());
    }
  };

  const isAllSelected =
    filteredRows.length > 0 && selectedKeys.size === filteredRows.length;

  const handleAddRow = () => {
    const tempId = `new_${Date.now()}`;
    const newRow: SubjectRow = {
      subject_id: 0,
      _tempId: tempId,
      subject_code: "",
      name: "",
      subject_type: "CORE" as SubjectType,
      evaluation_type: EvaluationType.SCORE,
      frequent_score_count: 3,
      grade_levels: [],
      is_active: false,
      can_deactivate: true,
      _isNew: true,
      _isDirty: true,
    };
    setRows((prev) => [...prev, newRow]);
  };

  const handleFieldChange = (
    key: string | number,
    field: keyof YearSubjectItem,
    value: string | number | null,
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        const rKey = r.subject_id ? r.subject_id : r._tempId!;
        if (rKey === key) {
          const updated = { ...r, [field]: value, _isDirty: true };
          if (field === "evaluation_type" && value === EvaluationType.REMARK) {
            updated.frequent_score_count = 3;
          }
          return updated;
        }
        return r;
      }),
    );
  };

  const GRADE_OPTIONS = ["GRADE_10", "GRADE_11", "GRADE_12"] as const;
  const GRADE_LABELS: Record<string, string> = {
    GRADE_10: "Khối 10",
    GRADE_11: "Khối 11",
    GRADE_12: "Khối 12",
  };

  const handleGradeLevelToggle = (key: string | number, grade: string) => {
    setRows((prev) =>
      prev.map((r) => {
        const rKey = r.subject_id ? r.subject_id : r._tempId!;
        if (rKey === key) {
          const current = r.grade_levels ?? [];
          const next = current.includes(grade)
            ? current.filter((g) => g !== grade)
            : [...current, grade];
          return { ...r, grade_levels: next, _isDirty: true };
        }
        return r;
      }),
    );
  };

  const executeDeleteSelected = async () => {
    const keysArray = Array.from(selectedKeys);
    const realIdsToDelete = keysArray.filter(
      (k) => typeof k === "number",
    ) as number[];

    try {
      if (realIdsToDelete.length > 0) {
        await adminSubjectService.deleteSubjects(realIdsToDelete);
      }
      setRows((prev) =>
        prev.filter((r) => {
          const key = r.subject_id ? r.subject_id : r._tempId!;
          return !keysArray.includes(key);
        }),
      );
      setSelectedKeys(new Set());
      toast.success("Xóa môn học thành công!");
    } catch {
      toast.error("Không thể xóa môn học.");
    }
  };

  const handleDeleteSelected = () => {
    const keysArray = Array.from(selectedKeys);
    if (keysArray.length === 0) return;
    setIsConfirmDeleteOpen(true);
  };

  const handleSaveAll = async () => {
    const dirtyRows = rows.filter((r) => r._isDirty);
    if (dirtyRows.length === 0) {
      toast.info("Không có thay đổi nào cần lưu.");
      return;
    }

    for (const r of dirtyRows) {
      if (!r.subject_code.trim()) {
        toast.error("Mã môn học không được để trống.");
        return;
      }
      if (!r.name.trim()) {
        toast.error("Tên môn học không được để trống.");
        return;
      }
      const duplicate = rows.find(
        (other) =>
          other.subject_code.trim().toUpperCase() ===
            r.subject_code.trim().toUpperCase() &&
          other.subject_id !== r.subject_id &&
          other._tempId !== r._tempId,
      );
      if (duplicate) {
        toast.error(`Mã môn học "${r.subject_code}" đã tồn tại.`);
        return;
      }
    }

    setSaving(true);
    try {
      for (const r of dirtyRows) {
        if (r._isNew) {
          await adminSubjectService.createSubject({
            subject_code: r.subject_code.trim().toUpperCase(),
            name: r.name.trim(),
            subject_type: r.subject_type,
            evaluation_type: r.evaluation_type,
            frequent_score_count: r.frequent_score_count,
            grade_levels: r.grade_levels,
          });
        } else {
          await adminSubjectService.updateSubject(r.subject_id, {
            name: r.name.trim(),
            subject_type: r.subject_type,
            frequent_score_count: r.frequent_score_count,
            grade_levels: r.grade_levels,
          });
        }
      }
      toast.success("Lưu cấu hình danh mục môn học thành công!");
      setSelectedKeys(new Set());
      await fetchData();
    } catch {
      toast.error("Lưu cấu hình môn học thất bại.");
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = rows.some((r) => r._isDirty);

  const filterTabs: { key: FilterTab; label: string }[] = [
    { key: "ALL", label: "Tất cả" },
    { key: "CORE", label: "Bắt buộc" },
    { key: "SECONDARY", label: "Tự chọn" },
    { key: EvaluationType.SCORE, label: "Tính điểm" },
    { key: EvaluationType.REMARK, label: "Nhận xét" },
  ];

  const countMap: Record<string, number> = {
    ALL: tabCounts.total_all,
    CORE: tabCounts.total_core,
    SECONDARY: tabCounts.total_secondary,
    [EvaluationType.SCORE]: tabCounts.total_score,
    [EvaluationType.REMARK]: tabCounts.total_remark,
  };

  const colSpan = 11;

  return (
    <div className="space-y-4">
      <UnsavedWarning
        isDirty={hasChanges}
        onConfirm={() => router.back()}
        onCancel={() => {}}
      />

      {/* ── Action Toolbar in Card ── */}
      <Card className="rounded-sm border border-border bg-card shadow-none">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã hoặc tên môn..."
                  className="h-8 w-[280px] text-xs pl-7 rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-ring transition-all font-medium"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={handleAddRow}
                size="sm"
                className="h-8 text-xs font-semibold rounded-sm gap-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm
              </Button>
              <Button
                onClick={handleDeleteSelected}
                variant="destructive"
                size="sm"
                disabled={selectedKeys.size === 0}
                className="h-8 text-xs font-semibold rounded-sm gap-1.5 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa ({selectedKeys.size})
              </Button>
              <Button
                onClick={handleSaveAll}
                disabled={saving || !hasChanges}
                size="sm"
                className="h-8 text-xs font-semibold rounded-sm gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Lưu
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Filter Tabs + Table in Card ── */}
      <Card className="rounded-sm border border-border bg-card shadow-none overflow-hidden animate-fade-in-up">
        {/* Filter Tabs (StatusTabs style) */}
        <div className="border-b border-border bg-secondary/15 px-4 flex flex-nowrap gap-1 overflow-x-auto scrollbar-none">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={cn(
                "px-4 py-3 text-xs font-semibold border-b-2 -mb-px flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all duration-200",
                activeFilter === tab.key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold font-mono transition-colors",
                  activeFilter === tab.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {countMap[tab.key]}
              </span>
            </button>
          ))}
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="border-collapse">
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead rowSpan={2} className="w-[48px] text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
                    <Checkbox
                      checked={isAllSelected}
                      onCheckedChange={handleSelectAll}
                      aria-label="Chọn tất cả"
                    />
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[100px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center"
                  >
                    Mã môn
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="min-w-0 flex-1 text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-left"
                  >
                    Tên môn học
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[160px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center"
                  >
                    Loại môn
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[160px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center"
                  >
                    Kiểu môn
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[220px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center"
                  >
                    Khối
                  </TableHead>
                  <TableHead
                    colSpan={3}
                    className="text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 border-b border-border"
                  >
                    Điểm đánh giá
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[80px] text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3"
                  >
                    Kích hoạt
                  </TableHead>
                </TableRow>
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="w-[70px] text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
                    ĐĐGTX
                  </TableHead>
                  <TableHead className="w-[60px] text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
                    ĐĐGGK
                  </TableHead>
                  <TableHead className="w-[60px] text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3">
                    ĐĐGCK
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody className="text-xs text-foreground">
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={colSpan} className="h-32 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span>Đang tải danh mục môn học...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={colSpan}
                      className="h-24 text-center text-xs text-muted-foreground"
                    >
                      Chưa có cấu hình môn học nào. Nhấp vào &ldquo;Thêm
                      môn&rdquo; để tạo mới.
                    </TableCell>
                  </TableRow>
                ) : filteredRows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={colSpan}
                      className="h-24 text-center text-xs text-muted-foreground"
                    >
                      Không tìm thấy môn học phù hợp với bộ lọc.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRows.map((row, index) => {
                    const key = row.subject_id ? row.subject_id : row._tempId!;
                    const isChecked = selectedKeys.has(key);

                    return (
                      <TableRow
                        key={key}
                        className={cn(
                          "hover:bg-muted/30 border-b border-border transition-colors",
                          row._isDirty && "bg-amber-50/10 hover:bg-amber-50/20",
                          !row.is_active && "opacity-50",
                        )}
                      >
                        <TableCell className="text-center py-2">
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={() => handleToggleSelectRow(key)}
                            aria-label={`Chọn môn ${row.name || "mới"}`}
                          />
                        </TableCell>

                        <TableCell className="text-center py-2">
                          <Input
                            value={row.subject_code}
                            onChange={(e) =>
                              handleFieldChange(
                                key,
                                "subject_code",
                                e.target.value,
                              )
                            }
                            placeholder="TOAN"
                            className="h-8 text-xs font-semibold text-center uppercase"
                            autoFocus={row._isNew}
                          />
                        </TableCell>

                        <TableCell className="text-left py-2">
                          <Input
                            value={row.name}
                            onChange={(e) =>
                              handleFieldChange(key, "name", e.target.value)
                            }
                            placeholder="Toán học"
                            className="h-8 text-xs"
                          />
                        </TableCell>

                        <TableCell className="text-center py-2">
                          <div className="flex gap-1 justify-center">
                            {(["CORE", "SECONDARY"] as SubjectType[]).map(
                              (t) => (
                                <button
                                  key={t}
                                  onClick={() =>
                                    handleFieldChange(key, "subject_type", t)
                                  }
                                  className={cn(
                                    "px-2 py-1 text-[10px] font-semibold rounded-sm border transition-colors cursor-pointer",
                                    row.subject_type === t
                                      ? t === "CORE"
                                        ? "bg-blue-100 text-blue-800 border-blue-200"
                                        : "bg-teal-100 text-teal-800 border-teal-200"
                                      : "bg-background text-muted-foreground border-border hover:bg-secondary",
                                  )}
                                >
                                  {t === "CORE" ? "Bắt buộc" : "Tự chọn"}
                                </button>
                              ),
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="text-center py-2">
                          <div className="flex gap-1 justify-center">
                            {[EvaluationType.SCORE, EvaluationType.REMARK].map(
                              (et) => (
                                <button
                                  key={et}
                                  onClick={() =>
                                    handleFieldChange(
                                      key,
                                      "evaluation_type",
                                      et,
                                    )
                                  }
                                  className={cn(
                                    "px-2 py-1 text-[10px] font-semibold rounded-sm border transition-colors cursor-pointer",
                                    row.evaluation_type === et
                                      ? et === EvaluationType.SCORE
                                        ? "bg-blue-100 text-blue-800 border-blue-200"
                                        : "bg-teal-100 text-teal-800 border-teal-200"
                                      : "bg-background text-muted-foreground border-border hover:bg-secondary",
                                  )}
                                >
                                  {et === EvaluationType.SCORE
                                    ? "Tính điểm"
                                    : "Nhận xét"}
                                </button>
                              ),
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="text-center py-2">
                          <div className="flex gap-1 justify-center">
                            {GRADE_OPTIONS.map((grade) => {
                              const active = (row.grade_levels ?? []).includes(
                                grade,
                              );
                              return (
                                <button
                                  key={grade}
                                  onClick={() =>
                                    handleGradeLevelToggle(key, grade)
                                  }
                                  className={cn(
                                    "px-2 py-1 text-[10px] font-semibold rounded-sm border transition-colors cursor-pointer",
                                    active
                                      ? "bg-amber-100 text-amber-800 border-amber-200"
                                      : "bg-background text-muted-foreground border-border hover:bg-secondary",
                                  )}
                                >
                                  {GRADE_LABELS[grade]}
                                </button>
                              );
                            })}
                          </div>
                        </TableCell>
                        <TableCell className="text-center py-2">
                          <Input
                            type="number"
                            min={1}
                            max={10}
                            disabled={
                              row.evaluation_type === EvaluationType.REMARK
                            }
                            value={row.frequent_score_count}
                            onChange={(e) =>
                              handleFieldChange(
                                key,
                                "frequent_score_count",
                                Number(e.target.value),
                              )
                            }
                            className="h-8 text-xs text-center"
                          />
                        </TableCell>

                        <TableCell className="text-center py-2">
                          <span className="text-xs font-semibold text-muted-foreground/60 bg-muted/60 px-1.5 py-0.5 rounded font-mono">
                            1
                          </span>
                        </TableCell>

                        <TableCell className="text-center py-2">
                          <span className="text-xs font-semibold text-muted-foreground/60 bg-muted/60 px-1.5 py-0.5 rounded font-mono">
                            1
                          </span>
                        </TableCell>

                        <TableCell className="text-center py-2">
                          {row.is_active && !row.can_deactivate ? (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger render={<span />}>
                                  <Toggle
                                    pressed={row.is_active}
                                    disabled
                                    aria-label={`Kích hoạt môn ${row.name}`}
                                  >
                                    <Checkbox
                                      checked={row.is_active}
                                      disabled
                                      className="pointer-events-none"
                                    />
                                  </Toggle>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {row.deactivate_block_reason ??
                                    "Không thể hủy kích hoạt môn học này"}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : (
                            <Toggle
                              pressed={row.is_active}
                              onPressedChange={(pressed: boolean) =>
                                handleToggleActivate({
                                  ...row,
                                  is_active: pressed,
                                })
                              }
                              disabled={row._toggling}
                              aria-label={`Kích hoạt môn ${row.name}`}
                            >
                              <Checkbox
                                checked={row.is_active}
                                disabled
                                className="pointer-events-none"
                              />
                            </Toggle>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Helper text for toggle column */}
      <div className="flex items-center justify-end gap-2 px-4 py-2 text-[10px] text-muted-foreground bg-muted/20">
        <span>Bật để môn học xuất hiện trong năm học này</span>
      </div>

      {/* ── Hint ── */}
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground px-1">
        <AlertCircle className="h-3.5 w-3.5" />
        <span>
          {academicYearId ? (
            <>
              Tích &ldquo;Kích hoạt&rdquo; để môn học xuất hiện trong năm học
              này. Chỉnh sửa trực tiếp trên bảng. Nhấn{" "}
              <kbd className="px-1 bg-muted border border-border rounded text-[10px]">
                Lưu
              </kbd>{" "}
              để lưu tất cả thay đổi.
            </>
          ) : (
            <>Vui lòng chọn niên khóa để quản lý cấu hình môn học.</>
          )}
        </span>
      </div>
      <ConfirmDialog
        open={isConfirmDeleteOpen}
        onOpenChange={setIsConfirmDeleteOpen}
        title="Xác nhận xóa môn học"
        description={`Bạn có chắc chắn muốn xóa ${selectedKeys.size} môn học đã chọn? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        cancelText="Hủy"
        onConfirm={executeDeleteSelected}
        variant="destructive"
      />
    </div>
  );
}
