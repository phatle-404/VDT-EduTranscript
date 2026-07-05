"use client";

import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getAcademicRankLabel,
  getAcademicRankBadgeClass,
} from "@/enums/academic-rank";
import { useStudentTranscripts } from "@/hooks/use-student-transcripts";

function TableSkeleton() {
  return (
    <div className="p-0 overflow-x-auto">
      <div className="min-w-[700px] space-y-3 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TranscriptTable() {
  const {
    data: transcript,
    isLoading,
    isError,
    refetch,
  } = useStudentTranscripts(undefined);

  if (isLoading) {
    return (
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm font-bold">Bảng điểm</CardTitle>
        </CardHeader>
        <TableSkeleton />
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-sm text-muted-foreground mb-3">
            Không thể tải bảng điểm.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Thử lại
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!transcript || transcript.subjects.length === 0) {
    return (
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm font-bold">Bảng điểm</CardTitle>
          {transcript && (
          <CardDescription className="text-[11px] text-muted-foreground">
            {transcript.className} — {transcript.academicYearName}
          </CardDescription>
          )}
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-sm text-muted-foreground">
            Chưa có dữ liệu điểm.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold">Bảng điểm</CardTitle>
          <CardDescription className="text-[11px] text-muted-foreground">
          {transcript.className} — {transcript.academicYearName}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <Table className="min-w-[700px]">
          <TableHeader className="bg-secondary/20 border-b border-border">
            <TableRow className="border-b border-border hover:bg-transparent">
              <TableHead className="text-xs font-bold text-foreground/80 w-12 text-center">
                STT
              </TableHead>
              <TableHead className="text-xs font-bold text-foreground/80">
                Môn học
              </TableHead>
              <TableHead className="text-xs font-bold text-foreground/80 text-center w-28">
                Giữa kỳ I
              </TableHead>
              <TableHead className="text-xs font-bold text-foreground/80 text-center w-28">
                Cuối kỳ I
              </TableHead>
              <TableHead className="text-xs font-bold text-foreground/80 text-center w-28">
                Giữa kỳ II
              </TableHead>
              <TableHead className="text-xs font-bold text-foreground/80 text-center w-28">
                Cuối kỳ II
              </TableHead>
              <TableHead className="text-xs font-bold text-primary text-center w-24 bg-primary/5">
                Cả năm
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="text-xs text-foreground font-medium">
            {transcript.subjects.map((subject, i) => (
              <TableRow
                key={subject.subject_code}
                className="border-b border-border hover:bg-accent/30 transition-all duration-200"
              >
                <TableCell className="text-center font-mono text-muted-foreground">
                  {i + 1}
                </TableCell>
                <TableCell className="font-bold text-foreground">
                  {subject.subject_name}
                </TableCell>
                <TableCell className="text-center font-mono">
                  {subject.midterm1 != null ? (
                    <span className="bg-muted px-1.5 py-0.5 rounded text-foreground font-semibold">
                      {subject.midterm1}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/30">—</span>
                  )}
                </TableCell>
                <TableCell className="text-center font-mono">
                  {subject.final1 != null ? (
                    <span className="bg-muted px-1.5 py-0.5 rounded text-foreground font-semibold">
                      {subject.final1}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/30">—</span>
                  )}
                </TableCell>
                <TableCell className="text-center font-mono">
                  {subject.midterm2 != null ? (
                    <span className="bg-muted px-1.5 py-0.5 rounded text-foreground font-semibold">
                      {subject.midterm2}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/30">—</span>
                  )}
                </TableCell>
                <TableCell className="text-center font-mono">
                  {subject.final2 != null ? (
                    <span className="bg-muted px-1.5 py-0.5 rounded text-foreground font-semibold">
                      {subject.final2}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/30">—</span>
                  )}
                </TableCell>
                <TableCell className="text-center font-mono font-bold text-primary bg-primary/5">
                  {subject.overallGrade != null
                    ? subject.overallGrade.toFixed(1)
                    : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="border-t border-border bg-muted/80 px-6 py-4">
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-medium">
                Điểm trung bình:
              </span>
              <span className="font-bold text-primary font-mono text-base">
                {transcript.yearSummary.gpa != null
                  ? transcript.yearSummary.gpa.toFixed(2)
                  : "—"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-medium">Hạnh kiểm:</span>
              <Badge
                variant="outline"
                className={getAcademicRankBadgeClass(
                  transcript.yearSummary.conduct,
                )}
              >
                {getAcademicRankLabel(transcript.yearSummary.conduct)}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-medium">Xếp hạng:</span>
              <span className="font-semibold text-foreground">
                {transcript.yearSummary.academicRanking != null
                  ? `${transcript.yearSummary.academicRanking}`
                  : "—"}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
