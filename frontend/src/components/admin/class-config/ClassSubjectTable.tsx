"use client";

import * as React from "react";
import { Save, Loader2, Search, Copy } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { adminClassService } from "@/services/admin-class";
import { adminAssignmentService } from "@/services/admin-assignment";
import type { ClassSubjectRow, TeacherPicker } from "@/types/admin";
import { getSubjectTypeLabel } from "@/enums/subject-type";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ClassSubjectTableProps {
  classId: number;
  academicYearId: number;
  gradeLevel: string;
  className: string;
}

export function ClassSubjectTable({
  classId,
  academicYearId,
  gradeLevel,
  className,
}: ClassSubjectTableProps) {
  const [subjects, setSubjects] = React.useState<ClassSubjectRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [applyDialogOpen, setApplyDialogOpen] = React.useState(false);
  const [applying, setApplying] = React.useState(false);

  const [overrides, setOverrides] = React.useState<
    Record<
      number,
      {
        is_active: boolean;
        s1_teacher: number | null;
        s2_teacher: number | null;
      }
    >
  >({});

  const [teacherMap, setTeacherMap] = React.useState<
    Record<number, TeacherPicker[]>
  >({});

  const isDirty = React.useMemo(
    () => Object.keys(overrides).length > 0,
    [overrides],
  );

  const loadSubjects = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminClassService.getClassSubjects(classId);
      setSubjects(res.subjects);
    } catch {
      toast.error("Không thể tải danh sách môn học.");
    } finally {
      setLoading(false);
    }
  }, [classId]);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await adminClassService.getClassSubjects(classId);
        if (!cancelled) setSubjects(res.subjects);
      } catch {
        if (!cancelled) toast.error("Không thể tải danh sách môn học.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [classId, academicYearId]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOverrides({});
  }, [classId]);

  const getEffectiveSubject = (row: ClassSubjectRow) => {
    const override = overrides[row.subject_id];
    if (!override) return row;
    return {
      ...row,
      is_active: override.is_active,
      semester1: row.semester1
        ? {
            ...row.semester1,
            teacher_id: override.s1_teacher,
            status:
              override.s1_teacher != null
                ? ("ASSIGNED" as const)
                : row.semester1.status,
          }
        : row.semester1,
      semester2: row.semester2
        ? {
            ...row.semester2,
            teacher_id: override.s2_teacher,
            status:
              override.s2_teacher != null
                ? ("ASSIGNED" as const)
                : row.semester2.status,
          }
        : row.semester2,
    };
  };

  const filteredSubjects = React.useMemo(() => {
    if (!searchQuery) return subjects;
    const q = searchQuery.toLowerCase();
    return subjects.filter(
      (s) =>
        s.subject_name.toLowerCase().includes(q) ||
        s.subject_code.toLowerCase().includes(q),
    );
  }, [subjects, searchQuery]);

  const fetchTeachers = async (subjectId: number) => {
    if (teacherMap[subjectId]) return;
    try {
      const teachers = await adminAssignmentService.getTeachersBySubject(
        subjectId,
        gradeLevel,
      );
      setTeacherMap((prev) => ({ ...prev, [subjectId]: teachers }));
    } catch {
      toast.error("Không thể tải danh sách giáo viên.");
    }
  };

  const handleToggleActive = (subjectId: number, currentActive: boolean) => {
    const subject = subjects.find((s) => s.subject_id === subjectId);
    if (!subject) return;

    const current = overrides[subjectId] || {
      is_active: subject.is_active,
      s1_teacher: subject.semester1?.teacher_id ?? null,
      s2_teacher: subject.semester2?.teacher_id ?? null,
    };

    setOverrides((prev) => ({
      ...prev,
      [subjectId]: {
        ...current,
        is_active: !currentActive,
        s1_teacher: !currentActive ? current.s1_teacher : null,
        s2_teacher: !currentActive ? current.s2_teacher : null,
      },
    }));
  };
  const handleTeacherChange = (
    subjectId: number,
    semester: "s1" | "s2",
    teacherIdStr: string | null,
  ) => {
    const subject = subjects.find((s) => s.subject_id === subjectId);
    if (!subject) return;

    const id =
      teacherIdStr === null || teacherIdStr === "none"
        ? null
        : Number(teacherIdStr);

    const current = overrides[subjectId] || {
      is_active: subject.is_active,
      s1_teacher: subject.semester1?.teacher_id ?? null,
      s2_teacher: subject.semester2?.teacher_id ?? null,
    };

    setOverrides((prev) => ({
      ...prev,
      [subjectId]: {
        ...current,
        [semester === "s1" ? "s1_teacher" : "s2_teacher"]: id,
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const subjectsPayload = subjects.map((row) => {
        const override = overrides[row.subject_id];
        return {
          subject_id: row.subject_id,
          is_active: override?.is_active ?? row.is_active,
          semester1_teacher_id:
            override?.s1_teacher ?? row.semester1?.teacher_id ?? null,
          semester2_teacher_id:
            override?.s2_teacher ?? row.semester2?.teacher_id ?? null,
        };
      });

      await adminClassService.saveClassSubjects(classId, {
        academic_year_id: academicYearId,
        subjects: subjectsPayload,
      });

      setOverrides({});
      toast.success("Lưu cấu hình phân công thành công!");
      await loadSubjects();
    } catch {
      toast.error("Lưu phân công thất bại.");
    } finally {
      setSaving(false);
    }
  };

  const handleApplyToGrade = async () => {
    setApplying(true);
    try {
      const res = await adminClassService.applyToGrade(classId, academicYearId);
      setApplyDialogOpen(false);
      if (res.errors.length > 0) {
        toast.warning(
          `Áp dụng thành công ${res.applied} lớp, bỏ qua ${res.skipped} lớp. ${res.errors.join("; ")}`,
        );
      } else {
        toast.success(
          `Áp dụng thành công cho ${res.applied} lớp! Bỏ qua ${res.skipped} lớp đã có phân công.`,
        );
      }
    } catch {
      toast.error("Không thể áp dụng cho toàn khối.");
    } finally {
      setApplying(false);
    }
  };

  const getTeacherName = (
    subjectId: number,
    teacherId: number | null,
  ): string => {
    if (teacherId == null) return "Chọn giáo viên...";
    const teachers = teacherMap[subjectId] || [];
    const teacher = teachers.find((t) => t.teacher_id === teacherId);
    return teacher?.full_name || "Chọn giáo viên...";
  };

  return (
    <div className="space-y-4">
      {/* ── Action Toolbar in Card ── */}
      <Card className="rounded-sm border border-border bg-card shadow-none">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên môn học..."
                className="h-8 w-[280px] text-xs pl-7 rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-ring transition-all font-medium"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={() => setApplyDialogOpen(true)}
                size="sm"
                variant="outline"
                className="h-8 text-xs font-semibold rounded-sm gap-1.5 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Áp dụng toàn khối
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving || !isDirty}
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

      {/* ── Table Grid in Card ── */}
      <Card className="rounded-sm border border-border bg-card shadow-none overflow-hidden animate-fade-in-up">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="border-collapse">
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead
                    rowSpan={2}
                    className="w-[48px] text-center text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3"
                  ></TableHead>
                  <TableHead
                    rowSpan={2}
                    className="w-[320px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3"
                  >
                    Môn học
                  </TableHead>
                  <TableHead
                    colSpan={2}
                    className="text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center border-l border-border"
                  >
                    Giáo viên phụ trách
                  </TableHead>
                </TableRow>
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="w-[48px] text-center py-3" />
                  <TableHead className="w-[220px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center border-l border-border">
                    Học kỳ 1
                  </TableHead>
                  <TableHead className="w-[220px] text-[10px] font-extrabold text-foreground/80 uppercase tracking-wider py-3 text-center">
                    Học kỳ 2
                  </TableHead>
                </TableRow>
              </TableHeader>
                <TableBody className="text-xs text-foreground">
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-24 text-center text-xs text-muted-foreground"
                    >
                      <Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : filteredSubjects.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-24 text-center text-xs text-muted-foreground"
                    >
                      Không có môn học nào.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSubjects.map((row) => {
                    const effective = getEffectiveSubject(row);
                    const isActive = effective.is_active;

                    const matchesGrade =
                      row.grade_levels?.includes(gradeLevel) ?? true;

                    return (
                      <TableRow
                        key={row.subject_id}
                        className={cn(
                          "hover:bg-muted/20 border-b border-border transition-colors",
                          !isActive && "opacity-40",
                          !matchesGrade && "opacity-30",
                        )}
                      >
                        <TableCell className="py-3 px-2 text-center">
                          <Checkbox
                            checked={isActive}
                            onCheckedChange={() =>
                              handleToggleActive(row.subject_id, isActive)
                            }
                            aria-label={`Đánh dấu môn ${row.subject_name}`}
                          />
                        </TableCell>
                        <TableCell className="py-3 px-3">
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                              {row.subject_name}
                              {!matchesGrade && (
                                <span className="text-[9px] font-bold bg-muted text-muted-foreground px-1 py-0.5 rounded-sm uppercase">
                                  Không phù hợp khối
                                </span>
                              )}
                            </span>
                            <span className="text-[9px] text-muted-foreground font-mono">
                              {row.subject_code} •{" "}
                              {getSubjectTypeLabel(row.subject_type)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-3 px-3 border-l border-border">
                          {row.semester1 ? (
                            <Select
                              value={
                                effective.semester1?.teacher_id?.toString() ||
                                ""
                              }
                              onValueChange={(v: string | null) =>
                                handleTeacherChange(row.subject_id, "s1", v)
                              }
                              onOpenChange={(open) => {
                                if (open) fetchTeachers(row.subject_id);
                              }}
                              disabled={!isActive}
                            >
                              <SelectTrigger
                                className={cn(
                                  "h-8 rounded-sm border-border bg-background text-xs font-medium cursor-pointer",
                                  !isActive && "cursor-not-allowed",
                                )}
                              >
                                <SelectValue>
                                  {getTeacherName(
                                    row.subject_id,
                                    effective.semester1?.teacher_id ?? null,
                                  )}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none" className="text-xs">
                                  Không phân công
                                </SelectItem>
                                {(teacherMap[row.subject_id] || []).map((t) => (
                                  <SelectItem
                                    key={t.teacher_id}
                                    value={t.teacher_id.toString()}
                                    className="text-xs"
                                  >
                                    {t.full_name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-3 px-3">
                          {row.semester2 ? (
                            <Select
                              value={
                                effective.semester2?.teacher_id?.toString() ||
                                ""
                              }
                              onValueChange={(v: string | null) =>
                                handleTeacherChange(row.subject_id, "s2", v)
                              }
                              onOpenChange={(open) => {
                                if (open) fetchTeachers(row.subject_id);
                              }}
                              disabled={!isActive}
                            >
                              <SelectTrigger
                                className={cn(
                                  "h-8 rounded-sm border-border bg-background text-xs font-medium cursor-pointer",
                                  !isActive && "cursor-not-allowed",
                                )}
                              >
                                <SelectValue>
                                  {getTeacherName(
                                    row.subject_id,
                                    effective.semester2?.teacher_id ?? null,
                                  )}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none" className="text-xs">
                                  Không phân công
                                </SelectItem>
                                {(teacherMap[row.subject_id] || []).map((t) => (
                                  <SelectItem
                                    key={t.teacher_id}
                                    value={t.teacher_id.toString()}
                                    className="text-xs"
                                  >
                                    {t.full_name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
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

      {/* ── Apply to Grade Dialog ── */}
      <Dialog open={applyDialogOpen} onOpenChange={setApplyDialogOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Áp dụng toàn khối
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Sao chép cấu hình phân công môn học từ lớp{" "}
              <strong>{className}</strong> sang tất cả lớp cùng khối. Lớp đã có
              phân công sẽ được bỏ qua.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setApplyDialogOpen(false)}
              disabled={applying}
              className="text-xs font-semibold rounded-sm h-9 cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={handleApplyToGrade}
              disabled={applying}
              className="text-xs font-semibold rounded-sm h-9 cursor-pointer bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {applying ? "Đang áp dụng..." : "Xác nhận"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
