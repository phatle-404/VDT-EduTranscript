"use client";

import * as React from "react";
import { curriculumService } from "@/services/curriculum";
import { adminClassService } from "@/services/admin-class";
import type { AdminAcademicYear, AdminClass } from "@/types/admin";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ClassSubjectTable } from "./ClassSubjectTable";
import { SubjectConfigTab } from "./SubjectConfigTab";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { CalendarDays, BookOpen, Layers } from "lucide-react";

export function ClassConfigPage() {
  const [activeTab, setActiveTab] = React.useState<string>("subjects");
  const [years, setYears] = React.useState<AdminAcademicYear[]>([]);
  const [classes, setClasses] = React.useState<AdminClass[]>([]);
  const [selectedYearId, setSelectedYearId] = React.useState<number | null>(
    null,
  );
  const [selectedClassIdState, setSelectedClassId] = React.useState<
    number | null
  >(null);
  const [selectedGrade, setSelectedGrade] = React.useState<string>("GRADE_10");

  const [loadingYears, setLoadingYears] = React.useState(true);
  const [loadingClasses, setLoadingClasses] = React.useState(false);

  const filteredClasses = React.useMemo(() => {
    if (selectedGrade === "ALL") return classes;
    return classes.filter((c) => c.grade_level === selectedGrade);
  }, [classes, selectedGrade]);

  const selectedClassId = React.useMemo(() => {
    if (filteredClasses.length > 0) {
      if (
        !selectedClassIdState ||
        !filteredClasses.some((cls) => cls.id === selectedClassIdState)
      ) {
        return filteredClasses[0].id;
      }
      return selectedClassIdState;
    }
    return null;
  }, [filteredClasses, selectedClassIdState]);

  const selectedClass = React.useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId],
  );

  React.useEffect(() => {
    curriculumService
      .getAcademicYears()
      .then((data) => {
        setYears(data);
        if (data.length > 0) {
          const latest = data[data.length - 1];
          setSelectedYearId(latest.id);
        }
      })
      .catch(() => toast.error("Không thể tải danh sách năm học."))
      .finally(() => setLoadingYears(false));
  }, []);

  React.useEffect(() => {
    if (!selectedYearId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingClasses(true);
    setSelectedClassId(null);
    adminClassService
      .getClasses({ academic_year_id: selectedYearId })
      .then((res) => {
        if (!cancelled) setClasses(res.data);
      })
      .catch(() => toast.error("Không thể tải danh sách lớp."))
      .finally(() => {
        if (!cancelled) setLoadingClasses(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedYearId]);

  return (
    <div className="space-y-4">
      {/* ── Global Year Filter ── */}
      <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-card border border-border rounded-xl shadow-sm">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-semibold text-foreground">
            Niên khóa:
          </span>
          {loadingYears ? (
            <Skeleton className="h-9 w-[150px]" />
          ) : (
            <Select
              value={selectedYearId?.toString() || ""}
              onValueChange={(v) => setSelectedYearId(Number(v))}
            >
              <SelectTrigger className="w-[160px] h-9 text-xs font-semibold rounded-sm border-border bg-background hover:bg-secondary">
                <SelectValue placeholder="Chọn năm học">
                  {selectedYearId
                    ? years.find((y) => y.id === selectedYearId)?.name
                    : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem
                    key={y.id}
                    value={y.id.toString()}
                    className="text-xs"
                  >
                    {y.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* ── Tabs Container ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full max-w-[400px] grid-cols-2 bg-secondary/20 p-1 rounded-lg">
          <TabsTrigger
            value="subjects"
            className="text-xs font-semibold py-2 rounded-sm gap-1.5 cursor-pointer data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Cấu hình môn học
          </TabsTrigger>
          <TabsTrigger
            value="assignments"
            className="text-xs font-semibold py-2 rounded-sm gap-1.5 cursor-pointer data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            <Layers className="h-3.5 w-3.5" />
            Môn học cho lớp
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Subject Catalog Config */}
        <TabsContent
          value="subjects"
          className="mt-4 focus-visible:outline-none"
        >
          <SubjectConfigTab academicYearId={selectedYearId ?? undefined} />
        </TabsContent>

        {/* Tab 2: Class Assignments */}
        <TabsContent
          value="assignments"
          className="mt-4 focus-visible:outline-none space-y-4"
        >
          {/* ── Control Bar ── */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-card border border-border rounded-xl shadow-sm">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Khối:
                </span>
                <Select
                  value={selectedGrade}
                  onValueChange={(v) => setSelectedGrade(v || "GRADE_10")}
                >
                  <SelectTrigger className="w-[120px] h-9 text-xs font-semibold rounded-sm border-border bg-background hover:bg-secondary">
                    <SelectValue placeholder="Chọn khối">
                      {selectedGrade === "ALL" && "Tất cả khối"}
                      {selectedGrade === "GRADE_10" && "Khối 10"}
                      {selectedGrade === "GRADE_11" && "Khối 11"}
                      {selectedGrade === "GRADE_12" && "Khối 12"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL" className="text-xs">
                      Tất cả khối
                    </SelectItem>
                    <SelectItem value="GRADE_10" className="text-xs">
                      Khối 10
                    </SelectItem>
                    <SelectItem value="GRADE_11" className="text-xs">
                      Khối 11
                    </SelectItem>
                    <SelectItem value="GRADE_12" className="text-xs">
                      Khối 12
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Class tabs */}
          {loadingClasses ? (
            <div className="flex gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-20 rounded-sm" />
              ))}
            </div>
          ) : classes.length > 0 && filteredClasses.length > 0 ? (
            <Tabs
              value={String(selectedClassId ?? "")}
              onValueChange={(v) => setSelectedClassId(Number(v))}
            >
              <TabsList className="w-full justify-start border-b border-border bg-secondary/15 px-4 rounded-none h-auto gap-1 overflow-x-auto">
                {filteredClasses.map((cls) => (
                  <TabsTrigger
                    key={cls.id}
                    value={String(cls.id)}
                    className="px-4 py-3 text-xs font-semibold border-b-2 -mb-px data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none border-transparent text-muted-foreground hover:text-foreground rounded-none bg-transparent cursor-pointer whitespace-nowrap"
                  >
                    Lớp {cls.name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          ) : classes.length > 0 ? (
            <div className="text-center py-4 text-xs text-muted-foreground bg-card border border-border rounded-sm">
              Không có lớp nào thuộc khối đang chọn.
            </div>
          ) : selectedYearId ? (
            <div className="text-center py-4 text-xs text-muted-foreground bg-card border border-border rounded-sm">
              Không có lớp nào trong năm học này.
            </div>
          ) : null}

          {/* Subject Assignment Table */}
          {!loadingClasses && selectedClassId && selectedYearId && (
            <ClassSubjectTable
              classId={selectedClassId}
              academicYearId={selectedYearId}
              gradeLevel={selectedClass?.grade_level ?? selectedGrade}
              className={selectedClass?.name ?? ""}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
