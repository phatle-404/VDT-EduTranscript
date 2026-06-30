export interface ExcelExportResult {
  buffer: Buffer;
  filename: string;
}

function sanitize(name: string): string {
  return name.replace(/[<>:"/\\|?*]/g, '_').trim();
}

export function studentListFilename(
  academicYear: string,
  className: string,
): string {
  return sanitize(`${academicYear}_DanhSachHS_${className}.xlsx`);
}

export function gradebookFilename(
  academicYear: string,
  className: string,
  subjectName: string,
  semester: string,
  teacherName?: string,
): string {
  if (className) {
    return sanitize(
      `${academicYear}_${className}_BangDiem_${subjectName}_${semester}.xlsx`,
    );
  }
  return sanitize(
    `${academicYear}_BangDiem_${subjectName}_${teacherName ?? 'Unknown'}_${semester}.xlsx`,
  );
}

export function monitoringSummaryFilename(
  academicYear: string,
  className: string,
  term: string,
): string {
  const termLabel = term === 'ALL' ? 'CaNam' : term;
  return sanitize(
    `${academicYear}_${className}_BangDiemTongKet_${termLabel}.xlsx`,
  );
}
