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
import { SKELETON_ROW_COUNT, EvaluationType } from "@/enums/gradebook";
import { FileSpreadsheet, Check, AlertCircle, UploadCloud, FileText } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface GradeTableProps {
  students: StudentGradeRow[];
  frequentScoreCount: number;
  onGradesChange: (students: StudentGradeRow[]) => void;
  isLoading?: boolean;
  evaluationType: EvaluationType;
  isLocked: boolean;
  onManageProofs: (
    student: StudentGradeRow,
    initialType: "MIDTERM" | "FINAL" | "FREQUENT",
    scoreIndex?: number,
  ) => void;
}

function ProofButton({
  student,
  proofType,
  onManageProofs,
}: {
  student: StudentGradeRow;
  proofType: "MIDTERM" | "FINAL";
  onManageProofs: (
    student: StudentGradeRow,
    initialType: "MIDTERM" | "FINAL" | "FREQUENT",
    scoreIndex?: number,
  ) => void;
}) {
  const proofs = React.useMemo(() => {
    return (student.score_proofs || []).filter((p) => p.proof_type === proofType);
  }, [student.score_proofs, proofType]);

  const hasProof = proofs.length > 0;
  const count = proofs.length;
  const hasScore =
    proofType === "MIDTERM"
      ? student.score_midterm !== null
      : student.score_final !== null;
  const label = proofType === "MIDTERM" ? "GK" : "CK";

  if (!hasScore) {
    return (
      <button
        type="button"
        onClick={() => onManageProofs(student, proofType)}
        className="text-muted-foreground hover:text-primary p-1 rounded hover:bg-muted transition-colors"
        title={`Quản lý minh chứng ${label}`}
      >
        <UploadCloud className="h-3.5 w-3.5" />
      </button>
    );
  }

  const triggerButton = (
    <button
      type="button"
      onClick={() => onManageProofs(student, proofType)}
      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition-all duration-150 ${
        hasProof
          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
          : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 animate-pulse"
      }`}
    >
      {hasProof ? (
        <>
          <Check className="h-3 w-3 shrink-0" />
          <span>
            {label} ({count})
          </span>
        </>
      ) : (
        <>
          <AlertCircle className="h-3 w-3 shrink-0 animate-bounce" />
          <span>Thiếu MC {label}</span>
        </>
      )}
    </button>
  );

  if (!hasProof) {
    return triggerButton;
  }

  return (
    <TooltipProvider delay={200}>
      <Tooltip>
        <TooltipTrigger render={triggerButton} />
        <TooltipContent className="p-3 bg-slate-900 border border-slate-800 text-white max-w-[280px] rounded-lg shadow-xl z-50">
          <div className="space-y-2">
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Minh chứng đã đính kèm ({count})
            </p>
            <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
              {proofs.map((proof) => {
                const isPdf = proof.image_url.toLowerCase().endsWith(".pdf");
                return (
                  <div
                    key={proof.id}
                    className="flex items-center gap-2 text-[11px] truncate text-slate-300"
                  >
                    {isPdf ? (
                      <FileText className="h-3.5 w-3.5 text-red-400 shrink-0" />
                    ) : (
                      <div className="h-5 w-5 rounded overflow-hidden shrink-0 border border-slate-700 bg-slate-850">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={proof.image_url}
                          className="h-full w-full object-cover"
                          alt="thumbnail"
                        />
                      </div>
                    )}
                    <span className="truncate max-w-[190px]">
                      {proof.image_url.split("/").pop()}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-[9px] text-slate-500 italic border-t border-slate-800/80 pt-1">
              Nhấp chuột để quản lý/xem chi tiết
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const formatScore = (val: number | null | undefined): string => {
  if (val === null || val === undefined) return "";
  const rounded = Math.round(val * 10) / 10;
  return rounded % 1 === 0 ? rounded.toString() : rounded.toFixed(1);
};

function ScoreInput({
  value,
  onChange,
  disabled,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  disabled?: boolean;
}) {
  const [localValue, setLocalValue] = React.useState(formatScore(value));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "" || /^\d{0,2}(\.\d*)?$/.test(raw)) {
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
        setLocalValue(formatScore(rounded));
      } else {
        setLocalValue(formatScore(value));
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
      disabled={disabled}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Tab") {
          e.preventDefault();
          commitValue();
        }
        if (e.key === "Escape") {
          setLocalValue(formatScore(value));
        }
      }}
      aria-label="Điểm số"
      className="w-full h-7 text-center text-[12px] font-mono font-semibold rounded-none border-0 bg-transparent focus:ring-0 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    />
  );
}

function RemarkSelect({
  value,
  onChange,
  disabled,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  disabled?: boolean;
}) {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "") {
      onChange(null);
    } else {
      onChange(parseFloat(val));
    }
  };

  return (
    <select
      value={value === null ? "" : value.toString()}
      onChange={handleChange}
      disabled={disabled}
      aria-label="Chọn nhận xét"
      className="w-full h-7 text-center text-[12px] font-sans font-semibold rounded-none border-0 bg-transparent focus:ring-0 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer py-0 px-2 appearance-none"
    >
      <option value="">—</option>
      <option value="1">Đ</option>
      <option value="0">CĐ</option>
    </select>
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
          <TableCell className="w-14 py-1.5">
            <Skeleton className="h-5 w-10 rounded mx-auto" />
          </TableCell>
          <TableCell className="w-14 py-1.5">
            <Skeleton className="h-5 w-10 rounded mx-auto" />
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
  evaluationType,
  isLocked,
  onManageProofs,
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
          frequentScoreCount,
        );

        return newStudent;
      });

      onGradesChange(updated);
    },
    [students, onGradesChange, frequentScoreCount],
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
              className="w-14 text-center text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300"
            >
              MC GK
            </TableHead>
            <TableHead
              rowSpan={2}
              className="w-12 text-center text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300"
            >
              DDGCK
            </TableHead>
            <TableHead
              rowSpan={2}
              className="w-14 text-center text-[10px] font-bold text-foreground/70 uppercase tracking-wider py-2 border-r border-neutral-300"
            >
              MC CK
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
                colSpan={7 + frequentScoreCount}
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
                    {evaluationType === EvaluationType.SCORE ? (
                      <ScoreInput
                        key={`${student.student_id}-freq-${i}-${score}`}
                        value={score}
                        disabled={isLocked}
                        onChange={(v) =>
                          handleScoreChange(
                            student.student_id,
                            `frequent_${i}`,
                            v,
                          )
                        }
                      />
                    ) : (
                      <RemarkSelect
                        key={`${student.student_id}-freq-${i}-${score}`}
                        value={score}
                        disabled={isLocked}
                        onChange={(v) =>
                          handleScoreChange(
                            student.student_id,
                            `frequent_${i}`,
                            v,
                          )
                        }
                      />
                    )}
                  </TableCell>
                ))}
                <TableCell className="text-center py-0.5 px-0 border-r border-neutral-300">
                  {evaluationType === EvaluationType.SCORE ? (
                    <ScoreInput
                      key={`${student.student_id}-mid-${student.score_midterm}`}
                      value={student.score_midterm}
                      disabled={isLocked}
                      onChange={(v) =>
                        handleScoreChange(
                          student.student_id,
                          "score_midterm",
                          v,
                        )
                      }
                    />
                  ) : (
                    <RemarkSelect
                      key={`${student.student_id}-mid-${student.score_midterm}`}
                      value={student.score_midterm}
                      disabled={isLocked}
                      onChange={(v) =>
                        handleScoreChange(
                          student.student_id,
                          "score_midterm",
                          v,
                        )
                      }
                    />
                  )}
                </TableCell>
                <TableCell className="text-center py-1 border-r border-neutral-300">
                  <ProofButton
                    student={student}
                    proofType="MIDTERM"
                    onManageProofs={onManageProofs}
                  />
                </TableCell>
                <TableCell className="text-center py-0.5 px-0 border-r border-neutral-300">
                  {evaluationType === EvaluationType.SCORE ? (
                    <ScoreInput
                      key={`${student.student_id}-final-${student.score_final}`}
                      value={student.score_final}
                      disabled={isLocked}
                      onChange={(v) =>
                        handleScoreChange(student.student_id, "score_final", v)
                      }
                    />
                  ) : (
                    <RemarkSelect
                      key={`${student.student_id}-final-${student.score_final}`}
                      value={student.score_final}
                      disabled={isLocked}
                      onChange={(v) =>
                        handleScoreChange(student.student_id, "score_final", v)
                      }
                    />
                  )}
                </TableCell>
                <TableCell className="text-center py-1 border-r border-neutral-300">
                  <ProofButton
                    student={student}
                    proofType="FINAL"
                    onManageProofs={onManageProofs}
                  />
                </TableCell>
                <TableCell className="text-center py-0.5 px-0 border-r border-neutral-300 bg-neutral-50/50">
                  <span className="block w-full h-7 leading-7 text-center text-[14px]! font-semibold font-mono text-emerald-600">
                    {gradebookService.hasAllScores(
                      student.frequent_scores,
                      student.score_midterm,
                      student.score_final,
                      frequentScoreCount,
                    ) ? (
                      evaluationType === EvaluationType.SCORE
                        ? student.average_score !== null
                          ? formatScore(student.average_score)
                          : "—"
                        : student.score_final === 1.0
                          ? "Đ"
                          : "CĐ"
                    ) : (
                      "—"
                    )}
                  </span>
                </TableCell>
                <TableCell className="py-0.5 px-0">
                  <Textarea
                    value={student.remark ?? ""}
                    disabled={isLocked}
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
                    className="min-h-[28px] text-[12px]! font-sans font-normal resize-none rounded-none border-0 bg-transparent focus:ring-0 focus:outline-none transition-colors overflow-hidden disabled:opacity-60 disabled:cursor-not-allowed"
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
