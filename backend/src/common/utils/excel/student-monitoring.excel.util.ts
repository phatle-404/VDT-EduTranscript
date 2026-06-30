import * as ExcelJS from 'exceljs';
import { RemarkResult } from '@prisma/client';
import { StudentMonitoringResponseDto } from '../../../dtos';

export interface ExcelDetailedGradeRow {
  student_id: number;
  student_code: string;
  full_name: string;
  frequent: (number | RemarkResult | null)[];
  midterm: number | RemarkResult | null;
  final: number | RemarkResult | null;
  average: number | RemarkResult | null;
}

function formatExcelValue(
  val: number | string | null | undefined,
): number | string {
  if (val === null || val === undefined) return '—';
  if (val === RemarkResult.PASS) return 'Đạt';
  if (val === RemarkResult.FAIL) return 'Chưa đạt';
  return val;
}

function getStyles() {
  const borderStyle = {
    top: { style: 'thin' as const, color: { argb: 'FF000000' } },
    left: { style: 'thin' as const, color: { argb: 'FF000000' } },
    bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
    right: { style: 'thin' as const, color: { argb: 'FF000000' } },
  };

  const headerFont = {
    name: 'Arial',
    size: 10,
    bold: true,
    color: { argb: 'FFFFFFFF' },
  };

  const headerFill = {
    type: 'pattern' as const,
    pattern: 'solid' as const,
    fgColor: { argb: 'FF3B82F6' },
  };

  const headerAlign = {
    horizontal: 'center' as const,
    vertical: 'middle' as const,
    wrapText: true,
  };

  return { borderStyle, headerFont, headerFill, headerAlign };
}

function _buildAllTermsSheet(
  sheet: ExcelJS.Worksheet,
  gridData: StudentMonitoringResponseDto,
  teacherName: string,
  academicYearName: string,
  subjectList: Array<{ code: string; name: string }>,
) {
  const { borderStyle, headerFont, headerFill, headerAlign } = getStyles();
  const subjectsCount = subjectList.length;
  const gpaCol = 4 + subjectsCount;
  const rankCol = gpaCol + 1;

  sheet.mergeCells(2, 1, 2, rankCol);
  const titleCell = sheet.getCell('A2');
  titleCell.value = `BÁO CÁO TỔNG HỢP KẾT QUẢ HỌC TẬP - LỚP ${gridData.class_name}`;
  titleCell.font = { name: 'Arial', size: 16, bold: true };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.mergeCells(3, 1, 3, rankCol);
  const subtitleCell = sheet.getCell('A3');
  subtitleCell.value = `Niên khóa: ${academicYearName} | Giáo viên chủ nhiệm: ${teacherName}`;
  subtitleCell.font = { name: 'Arial', size: 11, italic: true };
  subtitleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.mergeCells('A5:A6');
  sheet.getCell('A5').value = 'STT';
  sheet.mergeCells('B5:B6');
  sheet.getCell('B5').value = 'Họ và tên';
  sheet.mergeCells('C5:C6');
  sheet.getCell('C5').value = 'Kỳ học';

  if (subjectsCount > 0) {
    const startCol = 4;
    const endCol = startCol + subjectsCount - 1;
    sheet.mergeCells(5, startCol, 5, endCol);
    sheet.getCell(5, startCol).value = 'Điểm TB môn học';

    subjectList.forEach((sub, idx) => {
      sheet.getCell(6, startCol + idx).value = sub.name;
    });
  }

  sheet.mergeCells(5, gpaCol, 6, gpaCol);
  sheet.getCell(5, gpaCol).value = 'ĐTB các môn';

  sheet.mergeCells(5, rankCol, 6, rankCol);
  sheet.getCell(5, rankCol).value = 'Xếp loại';

  for (let r = 5; r <= 6; r++) {
    for (let c = 1; c <= rankCol; c++) {
      const cell = sheet.getCell(r, c);
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = headerAlign;
      cell.border = borderStyle;
    }
  }

  sheet.getRow(2).height = 30;
  sheet.getRow(3).height = 20;
  sheet.getRow(5).height = 25;
  sheet.getRow(6).height = 25;

  let currentExcelRow = 7;
  gridData.students.forEach((student, idx) => {
    const stt = idx + 1;
    const startRow = currentExcelRow;

    sheet.mergeCells(startRow, 1, startRow + 2, 1);
    sheet.getCell(startRow, 1).value = stt;
    sheet.getCell(startRow, 1).alignment = {
      horizontal: 'center',
      vertical: 'middle',
    };

    sheet.mergeCells(startRow, 2, startRow + 2, 2);
    sheet.getCell(startRow, 2).value =
      `${student.full_name}\n(${student.student_code})`;
    sheet.getCell(startRow, 2).alignment = {
      horizontal: 'left',
      vertical: 'middle',
      wrapText: true,
    };

    sheet.getCell(startRow, 3).value = 'Học kỳ I';
    sheet.getCell(startRow + 1, 3).value = 'Học kỳ II';
    sheet.getCell(startRow + 2, 3).value = 'Cả năm';

    for (let r = startRow; r <= startRow + 2; r++) {
      sheet.getCell(r, 3).alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };
      sheet.getCell(r, 3).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: r === startRow + 2 ? 'FFE2E8F0' : 'FFEEF2F7' },
      };
    }

    subjectList.forEach((sub, subIdx) => {
      const studentSub = student.subjects.find(
        (s) => s.subject_code === sub.code,
      );
      const col = 4 + subIdx;

      const semester1Val = studentSub?.semester_1.average_score;
      const semester2Val = studentSub?.semester_2.average_score;
      const yearlyVal = studentSub?.yearly.average_score;

      sheet.getCell(startRow, col).value = formatExcelValue(semester1Val);
      sheet.getCell(startRow + 1, col).value = formatExcelValue(semester2Val);
      sheet.getCell(startRow + 2, col).value = formatExcelValue(yearlyVal);

      for (let r = startRow; r <= startRow + 2; r++) {
        const cell = sheet.getCell(r, col);
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        if (r === startRow + 2) {
          cell.font = { bold: true };
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF8FAFC' },
          };
        }
      }
    });

    sheet.getCell(startRow, gpaCol).value =
      student.semester_1_gpa !== null && student.semester_1_gpa !== undefined
        ? student.semester_1_gpa
        : '—';
    sheet.getCell(startRow + 1, gpaCol).value =
      student.semester_2_gpa !== null && student.semester_2_gpa !== undefined
        ? student.semester_2_gpa
        : '—';
    sheet.getCell(startRow + 2, gpaCol).value =
      student.yearly_gpa !== null && student.yearly_gpa !== undefined
        ? student.yearly_gpa
        : '—';

    sheet.getCell(startRow, rankCol).value = student.semester_1_rank || '—';
    sheet.getCell(startRow + 1, rankCol).value = student.semester_2_rank || '—';
    sheet.getCell(startRow + 2, rankCol).value = student.yearly_rank || '—';

    for (let r = startRow; r <= startRow + 2; r++) {
      sheet.getCell(r, gpaCol).alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };
      sheet.getCell(r, rankCol).alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };
      sheet.getCell(r, gpaCol).font = { bold: true };
      sheet.getCell(r, rankCol).font = { bold: true };
      sheet.getCell(r, gpaCol).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF1F5F9' },
      };
      sheet.getCell(r, rankCol).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF1F5F9' },
      };
    }

    for (let r = startRow; r <= startRow + 2; r++) {
      for (let c = 1; c <= rankCol; c++) {
        sheet.getCell(r, c).border = borderStyle;
        sheet.getCell(r, c).font = {
          name: 'Arial',
          size: 9,
          bold: sheet.getCell(r, c).font?.bold,
        };
      }
    }

    currentExcelRow += 3;
  });

  sheet.getColumn(1).width = 6;
  sheet.getColumn(2).width = 24;
  sheet.getColumn(3).width = 12;
  for (let c = 4; c < gpaCol; c++) {
    sheet.getColumn(c).width = 10;
  }
  sheet.getColumn(gpaCol).width = 14;
  sheet.getColumn(rankCol).width = 14;
}

function _buildSingleTermSheet(
  sheet: ExcelJS.Worksheet,
  gridData: StudentMonitoringResponseDto,
  teacherName: string,
  academicYearName: string,
  termOption: 'SEMESTER_1' | 'SEMESTER_2',
  subjectList: Array<{ code: string; name: string }>,
) {
  const { borderStyle, headerFont, headerFill, headerAlign } = getStyles();
  const subjectsCount = subjectList.length;
  const gpaCol = 3 + subjectsCount;
  const rankCol = gpaCol + 1;

  sheet.mergeCells(2, 1, 2, rankCol);
  const titleCell = sheet.getCell('A2');
  titleCell.value = `BÁO CÁO KẾT QUẢ HỌC TẬP - HỌC KỲ ${termOption === 'SEMESTER_1' ? 'I' : 'II'} - LỚP ${gridData.class_name}`;
  titleCell.font = { name: 'Arial', size: 16, bold: true };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.mergeCells(3, 1, 3, rankCol);
  const subtitleCell = sheet.getCell('A3');
  subtitleCell.value = `Niên khóa: ${academicYearName} | Giáo viên chủ nhiệm: ${teacherName}`;
  subtitleCell.font = { name: 'Arial', size: 11, italic: true };
  subtitleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  sheet.getCell('A5').value = 'STT';
  sheet.getCell('B5').value = 'Họ và tên';

  if (subjectsCount > 0) {
    for (let idx = 0; idx < subjectsCount; idx++) {
      sheet.getCell(5, 3 + idx).value = subjectList[idx].name;
    }
  }

  sheet.getCell(5, gpaCol).value = 'ĐTB các môn';
  sheet.getCell(5, rankCol).value = 'Xếp loại';

  for (let c = 1; c <= rankCol; c++) {
    const cell = sheet.getCell(5, c);
    cell.font = headerFont;
    cell.fill = headerFill;
    cell.alignment = headerAlign;
    cell.border = borderStyle;
  }

  sheet.getRow(2).height = 30;
  sheet.getRow(3).height = 20;
  sheet.getRow(5).height = 25;

  let currentExcelRow = 6;
  gridData.students.forEach((student, idx) => {
    const stt = idx + 1;
    const r = currentExcelRow;

    sheet.getCell(r, 1).value = stt;
    sheet.getCell(r, 1).alignment = {
      horizontal: 'center',
      vertical: 'middle',
    };

    sheet.getCell(r, 2).value =
      `${student.full_name}\n(${student.student_code})`;
    sheet.getCell(r, 2).alignment = {
      horizontal: 'left',
      vertical: 'middle',
      wrapText: true,
    };

    subjectList.forEach((sub, subIdx) => {
      const studentSub = student.subjects.find(
        (s) => s.subject_code === sub.code,
      );
      const col = 3 + subIdx;
      const val =
        termOption === 'SEMESTER_1'
          ? studentSub?.semester_1.average_score
          : studentSub?.semester_2.average_score;

      sheet.getCell(r, col).value = formatExcelValue(val);
      sheet.getCell(r, col).alignment = {
        horizontal: 'center',
        vertical: 'middle',
      };
    });

    const gpa =
      termOption === 'SEMESTER_1'
        ? student.semester_1_gpa
        : student.semester_2_gpa;
    const rank =
      termOption === 'SEMESTER_1'
        ? student.semester_1_rank
        : student.semester_2_rank;

    sheet.getCell(r, gpaCol).value =
      gpa !== null && gpa !== undefined ? gpa : '—';
    sheet.getCell(r, rankCol).value = rank || '—';

    sheet.getCell(r, gpaCol).alignment = {
      horizontal: 'center',
      vertical: 'middle',
    };
    sheet.getCell(r, rankCol).alignment = {
      horizontal: 'center',
      vertical: 'middle',
    };
    sheet.getCell(r, gpaCol).font = { bold: true };
    sheet.getCell(r, rankCol).font = { bold: true };
    sheet.getCell(r, gpaCol).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF1F5F9' },
    };
    sheet.getCell(r, rankCol).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF1F5F9' },
    };

    for (let c = 1; c <= rankCol; c++) {
      sheet.getCell(r, c).border = borderStyle;
      sheet.getCell(r, c).font = {
        name: 'Arial',
        size: 9,
        bold: sheet.getCell(r, c).font?.bold,
      };
    }

    sheet.getRow(r).height = 25;
    currentExcelRow++;
  });

  sheet.getColumn(1).width = 6;
  sheet.getColumn(2).width = 24;
  for (let c = 3; c < gpaCol; c++) {
    sheet.getColumn(c).width = 10;
  }
  sheet.getColumn(gpaCol).width = 14;
  sheet.getColumn(rankCol).width = 14;
}

function _buildDetailedSubjectSheets(
  workbook: ExcelJS.Workbook,
  subjectList: Array<{ code: string; name: string }>,
  gridData: StudentMonitoringResponseDto,
  teacherName: string,
  termOption: 'SEMESTER_1' | 'SEMESTER_2',
  detailedGradesMap: Map<string, ExcelDetailedGradeRow[]>,
) {
  const { borderStyle, headerFont, headerFill, headerAlign } = getStyles();

  for (const sub of subjectList) {
    const detailList = detailedGradesMap.get(sub.code) || [];
    const subSheet = workbook.addWorksheet(sub.name);
    const subHeadersCount = 6;

    subSheet.mergeCells(2, 1, 2, subHeadersCount);
    const subTitle = subSheet.getCell('A2');
    subTitle.value = `BẢNG ĐIỂM CHI TIẾT MÔN ${sub.name.toUpperCase()} - HỌC KỲ ${termOption === 'SEMESTER_1' ? 'I' : 'II'}`;
    subTitle.font = { name: 'Arial', size: 14, bold: true };
    subTitle.alignment = { horizontal: 'center', vertical: 'middle' };

    subSheet.mergeCells(3, 1, 3, subHeadersCount);
    const subSubtitle = subSheet.getCell('A3');
    subSubtitle.value = `Lớp: ${gridData.class_name} | Giáo viên chủ nhiệm: ${teacherName}`;
    subSubtitle.font = { name: 'Arial', size: 10, italic: true };
    subSubtitle.alignment = { horizontal: 'center', vertical: 'middle' };

    subSheet.getCell('A5').value = 'STT';
    subSheet.getCell('B5').value = 'Họ và tên';
    subSheet.getCell('C5').value = 'Điểm thường xuyên';
    subSheet.getCell('D5').value = 'Giữa kỳ';
    subSheet.getCell('E5').value = 'Cuối kỳ';
    subSheet.getCell('F5').value = 'TB môn';

    for (let c = 1; c <= subHeadersCount; c++) {
      const cell = subSheet.getCell(5, c);
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = headerAlign;
      cell.border = borderStyle;
    }

    subSheet.getRow(2).height = 25;
    subSheet.getRow(3).height = 18;
    subSheet.getRow(5).height = 22;

    let subRow = 6;
    detailList.forEach((detail, studentIdx) => {
      const stt = studentIdx + 1;
      const r = subRow;

      subSheet.getCell(r, 1).value = stt;
      subSheet.getCell(r, 2).value =
        `${detail.full_name}\n(${detail.student_code})`;

      const freqScores = detail.frequent || [];
      const freqText =
        freqScores
          .map((s) => {
            if (s === null || s === undefined) return '';
            if (typeof s === 'number') return s.toFixed(1);
            return s === RemarkResult.PASS ? 'Đ' : 'CĐ';
          })
          .filter((s) => s !== '')
          .join(', ') || '—';

      subSheet.getCell(r, 3).value = freqText;
      subSheet.getCell(r, 4).value = formatExcelValue(detail.midterm);
      subSheet.getCell(r, 5).value = formatExcelValue(detail.final);
      subSheet.getCell(r, 6).value = formatExcelValue(detail.average);

      for (let c = 1; c <= subHeadersCount; c++) {
        const cell = subSheet.getCell(r, c);
        cell.alignment =
          c === 2
            ? { horizontal: 'left', vertical: 'middle', wrapText: true }
            : { horizontal: 'center', vertical: 'middle' };
        cell.border = borderStyle;
        cell.font = {
          name: 'Arial',
          size: 9,
          bold: c === 6,
        };
      }

      subSheet.getRow(r).height = 25;
      subRow++;
    });

    subSheet.getColumn(1).width = 6;
    subSheet.getColumn(2).width = 24;
    subSheet.getColumn(3).width = 22;
    subSheet.getColumn(4).width = 12;
    subSheet.getColumn(5).width = 12;
    subSheet.getColumn(6).width = 12;
  }
}

/**
 * Build monitoring Excel report buffer
 */
export async function buildMonitoringExcel(
  gridData: StudentMonitoringResponseDto,
  teacherName: string,
  academicYearName: string,
  termOption: 'SEMESTER_1' | 'SEMESTER_2' | 'ALL' = 'ALL',
  includeSubjects = false,
  detailedGradesMap: Map<string, ExcelDetailedGradeRow[]> = new Map(),
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const mainSheetName =
    termOption === 'ALL'
      ? 'Tổng hợp'
      : `Học kỳ ${termOption === 'SEMESTER_1' ? 'I' : 'II'}`;
  const sheet = workbook.addWorksheet(mainSheetName);

  const subjectList =
    gridData.students[0]?.subjects.map((s) => ({
      code: s.subject_code,
      name: s.subject_name,
    })) || [];

  if (termOption === 'ALL') {
    _buildAllTermsSheet(
      sheet,
      gridData,
      teacherName,
      academicYearName,
      subjectList,
    );
  } else {
    _buildSingleTermSheet(
      sheet,
      gridData,
      teacherName,
      academicYearName,
      termOption,
      subjectList,
    );

    if (includeSubjects) {
      _buildDetailedSubjectSheets(
        workbook,
        subjectList,
        gridData,
        teacherName,
        termOption,
        detailedGradesMap,
      );
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
