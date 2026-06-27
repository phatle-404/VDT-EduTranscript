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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { StudentGradeRow } from "@/types/gradebook";
import { gradebookService } from "@/services/gradebook";
import { SKELETON_ROW_COUNT } from "@/enums/gradebook";
import { FileSpreadsheet } from "lucide-react";

interface GradeTableProps {
  students: StudentGradeRow[];
  frequentScoreCount: number;
  onGradesChange: (students: StudentGradeRow[]) => void;
  isLoading?: boolean;
}

function ScoreInput({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const [localValue, setLocalValue] = React.useState(value?.toString() ?? "");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "" || /^\d{0,2}(\.\d{0,1})?$/.test(raw)) {
      setLocalValue(raw);
    }
  };

  const commitValue = () => {
    if (localValue === "") {
      onChange(null);
    } else {
      const num = parseFloat(localValue);
      if (!isNaN(num) && num >= 0 && num <= 10) {
        const rounded = Math.round(num * 10) / 10;
        onChange(rounded);
        setLocalValue(rounded.toString());
      } else {
        setLocalValue(value?.toString() ?? "");
      }
    }
  };

  return (
    <Input
      type="text"
      inputMode="decimal"
      value={localValue}
      onChange={handleChange}
      onBlur={commitValue}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Tab") {
          e.preventDefault();
          commitValue();
        }
        if (e.key === "Escape") {
          setLocalValue(value?.toString() ?? "");
        }
      }}
      className="w-full h-7 text-center text-[12px] font-mono font-semibold rounded-none border-0 bg-transparent focus:ring-0 focus:outline-none transition-colors"
    />
  );
}

function TableSkeleton({ frequentScoreCount }: { frequentScoreCount: number }) {
  return (
    <>
      {Array.from({ length: SKELETON_ROW_COUNT }).map((_, i) => (
        <TableRow key={i} className="border-b border-neutral-200">
          <TableCell className="w-10 py-1.5">
            <Skeleton className="h-4 w-8 rounded" />
          </TableCell>
          <TableCell className="py-1.5">
            <Skeleton className="h-4 w-32 rounded" />
          </TableCell>
          {Array.from({ length: frequentScoreCount }).map((_, j) => (
            <TableCell key={j} className="w-12 py-1.5">
              <Skeleton className="h-7 w-10 rounded" />
            </TableCell>
          ))}
          <TableCell className="w-12 py-1.5">
            <Skeleton className="h-7 w-10 rounded" />
          </TableCell>
          <TableCell className="w-12 py-1.5">
            <Skeleton className="h-7 w-10 rounded" />
          </TableCell>
          <TableCell className="w-12 py-1.5">
            <Skeleton className="h-5 w-10 rounded" />
          </TableCell>
          <TableCell className="py-1.5">
            <Skeleton className="h-7 w-full rounded" />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

export function GradeTable({
  students,
  frequentScoreCount,
  onGradesChange,
  isLoading,
}: GradeTableProps) {
  const handleScoreChange = React.useCallback(
    (studentId: number, field: string, value: number | null) => {
      const updated = students.map((s) => {
        if (s.student_id !== studentId) return s;

        const newStudent = { ...s };

        if (field.startsWith("frequent_")) {
          const idx = parseInt(field.split("_")[1], 10);
          const newScores = [...newStudent.frequent_scores];
          newScores[idx] = value;
          newStudent.frequent_scores = newScores;
        } else if (field === "score_midterm") {
          newStudent.score_midterm = value;
        } else if (field === "score_final") {
          newStudent.score_final = value;
        }

        newStudent.average_score = gradebookService.calculateAverage(
          newStudent.frequent_scores,
          newStudent.score_midterm,
          newStudent.score_final,
        );

        return newStudent;
      });

      onGradesChange(updated);
    },
    [students, onGradesChange],
  );

  const handleRemarkChange = React.useCallback(
    (studentId: number, value: string) => {
      const updated = students.map((s) =>
        s.student_id === studentId ? { ...s, remark: value } : s,
      );
      onGradesChange(updated);
    },
    [students, onGradesChange],
  );

  return (
    <div className="overflow-x-auto">
      <Table className="border-collapse">
        <TableHeader>
          <TableRow className="border-b border-neutral-300 bg-muted/40">
            <TableHead
              rowSpan={2}
              className="w-10 text-center text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300"
            >
              STT
            </TableHead>
            <TableHead
              rowSpan={2}
              className="text-[10px] text-center font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300 min-w-[140px]"
            >
              Họ và tên
            </TableHead>
            <TableHead
              colSpan={frequentScoreCount}
              className="text-center text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300"
            >
              DDGTX
            </TableHead>
            <TableHead
              rowSpan={2}
              className="w-12 text-center text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300"
            >
              DDGGK
            </TableHead>
            <TableHead
              rowSpan={2}
              className="w-12 text-center text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300"
            >
              DDGCK
            </TableHead>
            <TableHead
              rowSpan={2}
              className="w-12 text-center text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300"
            >
              TBM
            </TableHead>
            <TableHead
              rowSpan={2}
              className="text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 text-center min-w-[180px]"
            >
              Nhận xét HK
            </TableHead>
          </TableRow>
          <TableRow className="border-b border-neutral-300 bg-muted/30">
            {Array.from({ length: frequentScoreCount }).map((_, i) => (
              <TableHead
                key={i}
                className="w-12 text-center text-[10px] font-bold text-foreground/60 py-1.5 border-r border-neutral-300"
              >
                {i + 1}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className="text-[11px] text-foreground">
          {isLoading ? (
            <TableSkeleton frequentScoreCount={frequentScoreCount} />
          ) : students.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={4 + frequentScoreCount}
                className="h-48 text-center bg-card"
              >
                <div className="flex flex-col items-center gap-3 text-muted-foreground py-12">
                  <div className="p-4 bg-muted/50 rounded-full">
                    <FileSpreadsheet className="h-10 w-10 text-muted-foreground/40" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-sm font-bold">Chưa có dữ liệu điểm</p>
                    <p className="text-xs">
                      Chọn năm học, lớp và học kỳ để hiển thị bảng điểm
                    </p>
                  </div>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            students.map((student, idx) => (
              <TableRow
                key={student.student_id}
                className="border-b border-neutral-200 hover:bg-blue-50/50 transition-colors"
              >
                <TableCell className="text-center font-mono text-muted-foreground py-1.5 border-r border-neutral-300">
                  {idx + 1}
                </TableCell>
                <TableCell className="py-1.5 border-r border-neutral-300">
                  <div className="min-w-0">
                    <p className="font-bold text-foreground truncate">
                      {student.full_name}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                      {student.student_code}
                    </p>
                  </div>
                </TableCell>
                {student.frequent_scores.map((score, i) => (
                  <TableCell
                    key={i}
                    className="text-center py-0.5 px-0 border-r border-neutral-300"
                  >
                    <ScoreInput
                      key={`${student.student_id}-freq-${i}-${score}`}
                      value={score}
                      onChange={(v) =>
                        handleScoreChange(
                          student.student_id,
                          `frequent_${i}`,
                          v,
                        )
                      }
                    />
                  </TableCell>
                ))}
                <TableCell className="text-center py-0.5 px-0 border-r border-neutral-300">
                  <ScoreInput
                    key={`${student.student_id}-mid-${student.score_midterm}`}
                    value={student.score_midterm}
                    onChange={(v) =>
                      handleScoreChange(student.student_id, "score_midterm", v)
                    }
                  />
                </TableCell>
                <TableCell className="text-center py-0.5 px-0 border-r border-neutral-300">
                  <ScoreInput
                    key={`${student.student_id}-final-${student.score_final}`}
                    value={student.score_final}
                    onChange={(v) =>
                      handleScoreChange(student.student_id, "score_final", v)
                    }
                  />
                </TableCell>
                <TableCell className="text-center py-0.5 px-0 border-r border-neutral-300">
                  <span className="block w-full h-7 leading-7 text-center !text-[14px] font-semibold font-mono text-emerald-600">
                    {student.average_score !== null
                      ? student.average_score.toFixed(1)
                      : "—"}
                  </span>
                </TableCell>
                <TableCell className="py-0.5 px-0">
                  <Textarea
                    value={student.remark ?? ""}
                    onChange={(e) => {
                      handleRemarkChange(student.student_id, e.target.value);
                      const target = e.target;
                      target.style.height = "auto";
                      target.style.height = `${target.scrollHeight}px`;
                    }}
                    ref={(el) => {
                      if (el) {
                        el.style.height = "auto";
                        el.style.height = `${el.scrollHeight}px`;
                      }
                    }}
                    className="min-h-[28px] !text-[12px] font-sans font-normal resize-none rounded-none border-0 bg-transparent focus:ring-0 focus:outline-none transition-colors overflow-hidden"
                    rows={1}
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
