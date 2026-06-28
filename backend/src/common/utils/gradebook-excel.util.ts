import * as ExcelJS from 'exceljs';
import { BadRequestException } from '@nestjs/common';
import { EvaluationType, SemesterName } from '@prisma/client';

export interface ExcelStudentGradeRow {
  student_code: string;
  full_name: string;
  frequent_scores: (number | null)[];
  score_midterm: number | null;
  score_final: number | null;
  average_score: number | null;
  remark: string | null;
}

export interface ExcelClassSheetData {
  classId: number;
  className: string;
  students: ExcelStudentGradeRow[];
}

/**
 * Converts col index (1-based) to letter (e.g. 1 -> A, 27 -> AA)
 */
function colIndexToLabel(col: number): string {
  let temp = col;
  let label = '';
  while (temp > 0) {
    const modulo = (temp - 1) % 26;
    label = String.fromCharCode(65 + modulo) + label;
    temp = Math.floor((temp - modulo) / 26);
  }
  return label;
}

/**
 * Safely converts an ExcelJS CellValue to a plain string.
 */
export function cellToText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }

  const obj = value as unknown as Record<string, unknown>;
  if (Array.isArray(obj.richText)) {
    const rtArray = obj.richText as Array<Record<string, unknown>>;
    return rtArray
      .map((rt) => (typeof rt.text === 'string' ? rt.text : ''))
      .join('');
  }
  if (typeof obj.text === 'string') return obj.text;
  if (obj.result !== undefined && obj.result !== null) {
    if (typeof obj.result === 'string') return obj.result;
    if (typeof obj.result === 'number' || typeof obj.result === 'boolean') {
      return String(obj.result);
    }
  }
  return '';
}

/**
 * Check if the text value is an excel formula pattern
 */
export function isFormulaPattern(val?: string | null): boolean {
  if (!val) return false;
  return /^[=+\-@]/.test(val.trim());
}

/**
 * Builds the Gradebook Excel workbook buffer
 */
export async function buildGradebookExcelTemplate(
  subjectName: string,
  evaluationType: EvaluationType,
  frequentScoreCount: number,
  semester: SemesterName,
  academicYearName: string,
  classSheets: ExcelClassSheetData[],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'VDT-EduTranscript';
  workbook.created = new Date();

  const semesterLabel =
    semester === SemesterName.SEMESTER_1 ? 'Học kỳ I' : 'Học kỳ II';

  for (const sheetData of classSheets) {
    const sheetName = sheetData.className.toUpperCase();
    const sheet = workbook.addWorksheet(sheetName);

    // Enable grid lines
    sheet.views = [{ showGridLines: true, state: 'frozen', ySplit: 4 }];

    // 1. Title
    sheet.mergeCells('A1:L1');
    const titleRow = sheet.getRow(1);
    titleRow.height = 32;
    const titleCell = titleRow.getCell(1);
    titleCell.value = `BẢNG KẾT QUẢ ĐÁNH GIÁ MÔN ${subjectName.toUpperCase()} LỚP ${sheetName}`;
    titleCell.font = { bold: true, size: 14, color: { argb: 'FF1A237E' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

    // 2. Subtitle
    sheet.mergeCells('A2:L2');
    const subRow = sheet.getRow(2);
    subRow.height = 20;
    const subCell = subRow.getCell(1);
    subCell.value = `${semesterLabel} - Năm học ${academicYearName}`;
    subCell.font = { italic: true, size: 10, color: { argb: 'FF5C6BC0' } };
    subCell.alignment = { vertical: 'middle', horizontal: 'center' };

    // Row 3 Title: Header Row 1
    // Row 4 Title: Header Row 2
    // Setup Column Widths
    const staticColsBefore = 3; // STT, StudentCode, FullName
    const colSTT = 1;
    const colCode = 2;
    const colName = 3;

    sheet.getColumn(colSTT).width = 6;
    sheet.getColumn(colCode).width = 14;
    sheet.getColumn(colName).width = 24;

    sheet.mergeCells(3, colSTT, 4, colSTT);
    sheet.getCell(3, colSTT).value = 'STT';

    sheet.mergeCells(3, colCode, 4, colCode);
    sheet.getCell(3, colCode).value = 'Mã học sinh';

    sheet.mergeCells(3, colName, 4, colName);
    sheet.getCell(3, colName).value = 'Họ và tên';

    // Frequent scores
    const freqStartCol = staticColsBefore + 1;
    const freqEndCol = staticColsBefore + frequentScoreCount;

    if (frequentScoreCount > 0) {
      sheet.mergeCells(3, freqStartCol, 3, freqEndCol);
      sheet.getCell(3, freqStartCol).value = 'ĐĐGTX';

      for (let i = 0; i < frequentScoreCount; i++) {
        const c = freqStartCol + i;
        sheet.getColumn(c).width = 8;
        sheet.getCell(4, c).value = i + 1;
      }
    }

    // Midterm
    const midtermCol = freqEndCol + 1;
    sheet.getColumn(midtermCol).width = 10;
    sheet.mergeCells(3, midtermCol, 4, midtermCol);
    sheet.getCell(3, midtermCol).value = 'ĐĐGGK';

    // Final
    const finalCol = midtermCol + 1;
    sheet.getColumn(finalCol).width = 10;
    sheet.mergeCells(3, finalCol, 4, finalCol);
    sheet.getCell(3, finalCol).value = 'ĐĐGCK';

    // Average (TBM)
    const avgCol = finalCol + 1;
    sheet.getColumn(avgCol).width = 12;
    sheet.mergeCells(3, avgCol, 4, avgCol);
    sheet.getCell(3, avgCol).value =
      semester === SemesterName.SEMESTER_1 ? 'TBM HK1' : 'TBM HK2';

    // Remark
    const remarkCol = avgCol + 1;
    sheet.getColumn(remarkCol).width = 30;
    sheet.mergeCells(3, remarkCol, 4, remarkCol);
    sheet.getCell(3, remarkCol).value = 'Nhận xét';

    // Header styling
    const headerFill: ExcelJS.Fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF303F9F' },
    };

    const headerFont = { bold: true, color: { argb: 'FFFFFFFF' }, size: 9 };
    const headerAlign: Partial<ExcelJS.Alignment> = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };

    const borderStyle = {
      top: { style: 'thin', color: { argb: 'FFC5CAE9' } },
      left: { style: 'thin', color: { argb: 'FFC5CAE9' } },
      bottom: { style: 'thin', color: { argb: 'FFC5CAE9' } },
      right: { style: 'thin', color: { argb: 'FFC5CAE9' } },
    } as ExcelJS.Borders;

    // Apply header style for row 3 & 4
    for (let r = 3; r <= 4; r++) {
      const row = sheet.getRow(r);
      row.height = 20;
      for (let c = 1; c <= remarkCol; c++) {
        const cell = row.getCell(c);
        cell.fill = headerFill;
        cell.font = headerFont;
        cell.alignment = headerAlign;
        cell.border = borderStyle;
      }
    }

    // Average Header Highlight
    sheet.getCell(3, avgCol).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1B5E20' }, // Dark green for average score
    };
    sheet.getCell(4, avgCol).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1B5E20' },
    };

    // Populate Student Data
    const startRowIndex = 5;
    sheetData.students.forEach((student, idx) => {
      const rowIndex = startRowIndex + idx;
      const row = sheet.getRow(rowIndex);
      row.height = 22;

      row.getCell(colSTT).value = idx + 1;
      row.getCell(colCode).value = student.student_code;
      row.getCell(colName).value = student.full_name;

      // Frequent scores
      for (let i = 0; i < frequentScoreCount; i++) {
        const c = freqStartCol + i;
        const val = student.frequent_scores[i];
        if (evaluationType === EvaluationType.SCORE) {
          row.getCell(c).value = val !== null ? val : '';
        } else {
          // Remark
          row.getCell(c).value = val === 1.0 ? 'Đ' : val === 0.0 ? 'CĐ' : '';
        }
      }

      // Midterm
      if (evaluationType === EvaluationType.SCORE) {
        row.getCell(midtermCol).value =
          student.score_midterm !== null ? student.score_midterm : '';
        row.getCell(finalCol).value =
          student.score_final !== null ? student.score_final : '';
      } else {
        row.getCell(midtermCol).value =
          student.score_midterm === 1.0
            ? 'Đ'
            : student.score_midterm === 0.0
              ? 'CĐ'
              : '';
        row.getCell(finalCol).value =
          student.score_final === 1.0
            ? 'Đ'
            : student.score_final === 0.0
              ? 'CĐ'
              : '';
      }

      // TBM Calculation formula (ignored on read, but useful for user presentation)
      const midtermLabel = `${colIndexToLabel(midtermCol)}${rowIndex}`;
      const finalLabel = `${colIndexToLabel(finalCol)}${rowIndex}`;
      const freqStartLabel = `${colIndexToLabel(freqStartCol)}${rowIndex}`;
      const freqEndLabel = `${colIndexToLabel(freqEndCol)}${rowIndex}`;

      if (evaluationType === EvaluationType.SCORE) {
        const totalWeight = frequentScoreCount + 5;
        if (frequentScoreCount > 0) {
          row.getCell(avgCol).value = {
            formula: `=IF(AND(COUNT(${freqStartLabel}:${freqEndLabel})=${frequentScoreCount}, ${midtermLabel}<>"", ${finalLabel}<>""), ROUND((SUM(${freqStartLabel}:${freqEndLabel}) + ${midtermLabel}*2 + ${finalLabel}*3) / ${totalWeight}, 1), "")`,
          };
        } else {
          row.getCell(avgCol).value = {
            formula: `=IF(AND(${midtermLabel}<>"", ${finalLabel}<>""), ROUND((${midtermLabel}*2 + ${finalLabel}*3) / 5, 1), "")`,
          };
        }
      } else {
        const countRangeLabel = `${freqStartLabel}:${midtermLabel}`;
        if (frequentScoreCount > 0) {
          row.getCell(avgCol).value = {
            formula: `=IF(AND(COUNTIF(${countRangeLabel}, "Đ") + COUNTIF(${countRangeLabel}, "CĐ") = ${frequentScoreCount + 1}, OR(${finalLabel}="Đ", ${finalLabel}="CĐ")), IF(${finalLabel}<>"Đ", "CĐ", IF(COUNTIF(${countRangeLabel}, "Đ") / ${frequentScoreCount + 1} >= 2/3, "Đ", "CĐ")), "")`,
          };
        } else {
          row.getCell(avgCol).value = {
            formula: `=IF(AND(OR(${midtermLabel}="Đ", ${midtermLabel}="CĐ"), OR(${finalLabel}="Đ", ${finalLabel}="CĐ")), IF(${finalLabel}<>"Đ", "CĐ", IF(${midtermLabel}="Đ", "Đ", "CĐ")), "")`,
          };
        }
      }

      // Remark text
      row.getCell(remarkCol).value = student.remark || '';

      // Formatting cells
      for (let c = 1; c <= remarkCol; c++) {
        const cell = row.getCell(c);
        cell.border = borderStyle;
        cell.font = { size: 10 };

        // Alignment
        if (c === colSTT || c === colCode) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (c === colName || c === remarkCol) {
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }

        // Lock columns
        if (c === colSTT || c === colCode || c === colName || c === avgCol) {
          // Lock these cells (STT, Student Code, Student Name, TBM)
          cell.protection = { locked: true };
        } else {
          cell.protection = { locked: false };
        }

        // Average score typography style
        if (c === avgCol) {
          cell.font = { bold: true, size: 10, color: { argb: 'FF1B5E20' } };
        }
      }
    });

    // Dropdown Data Validation for score cells
    const lastRowIndex = startRowIndex + sheetData.students.length - 1;
    if (sheetData.students.length > 0) {
      for (let r = startRowIndex; r <= lastRowIndex; r++) {
        // Validation for each score column
        for (let c = freqStartCol; c <= finalCol; c++) {
          const cell = sheet.getRow(r).getCell(c);
          if (evaluationType === EvaluationType.SCORE) {
            cell.dataValidation = {
              type: 'decimal',
              operator: 'between',
              formulae: ['0.0', '10.0'],
              showErrorMessage: true,
              errorTitle: 'Điểm số không hợp lệ',
              error:
                'Điểm số phải là số thập phân nằm trong khoảng từ 0.0 đến 10.0',
            };
          } else {
            // Dropdown list for remark Đ / CĐ
            cell.dataValidation = {
              type: 'list',
              allowBlank: true,
              formulae: ['"Đ,CĐ"'],
              showErrorMessage: true,
              errorTitle: 'Nhận xét không hợp lệ',
              error: 'Chỉ chấp nhận giá trị Đ (Đạt) hoặc CĐ (Chưa đạt)',
            };
          }
        }
      }
    }

    // Enable sheet protection to prevent modifying locked cells
    await sheet.protect('', {
      selectLockedCells: true,
      selectUnlockedCells: true,
      formatCells: false,
      formatColumns: false,
      formatRows: false,
      insertColumns: false,
      insertRows: false,
      insertHyperlinks: false,
      deleteColumns: false,
      deleteRows: false,
      sort: false,
      autoFilter: false,
      pivotTables: false,
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(new Uint8Array(arrayBuffer));
}

export interface ParsedStudentGradeRow {
  student_code: string;
  full_name: string;
  frequent_scores: (number | null)[];
  score_midterm: number | null;
  score_final: number | null;
  remark: string | null;
}

export interface ParsedSheetResult {
  className: string;
  rows: {
    rowIndex: number;
    studentCode: string;
    fullName: string;
    data: ParsedStudentGradeRow | null;
    error: string | null;
  }[];
}

/**
 * Parses uploaded Excel workbook buffer for Gradebook updates
 */
export async function parseGradebookExcelBuffer(
  buffer: Buffer,
  evaluationType: EvaluationType,
  frequentScoreCount: number,
  expectedSubjectName: string,
  expectedAcademicYearName: string,
  expectedSemester: SemesterName,
  targetClassName?: string,
): Promise<ParsedSheetResult[]> {
  const workbook = new ExcelJS.Workbook();
  try {
    // @ts-expect-error TS2345: Node Buffer vs ExcelJS Buffer mismatch
    await workbook.xlsx.load(buffer);
  } catch {
    throw new BadRequestException(
      'File Excel không đúng định dạng hoặc đã bị hỏng',
    );
  }

  const semesterLabel =
    expectedSemester === SemesterName.SEMESTER_1 ? 'Học kỳ I' : 'Học kỳ II';
  const results: ParsedSheetResult[] = [];

  // Determine worksheets to process
  const sheetsToProcess: ExcelJS.Worksheet[] = [];
  if (targetClassName) {
    const sheet = workbook.getWorksheet(targetClassName.toUpperCase());
    if (!sheet) {
      throw new BadRequestException(
        `Không tìm thấy sheet ứng với lớp "${targetClassName.toUpperCase()}" trong file`,
      );
    }
    sheetsToProcess.push(sheet);
  } else {
    // Process all visible sheets except guide sheets if any
    workbook.eachSheet((sheet) => {
      const name = sheet.name.toUpperCase();
      if (
        name !== 'HUONGDANCHUNG' &&
        name !== 'DANHMUCDANTOC' &&
        sheet.state === 'visible'
      ) {
        sheetsToProcess.push(sheet);
      }
    });
  }

  if (sheetsToProcess.length === 0) {
    throw new BadRequestException(
      'Không tìm thấy sheet lớp học hợp lệ để xử lý',
    );
  }

  for (const sheet of sheetsToProcess) {
    const className = sheet.name.toUpperCase();
    const sheetRowsResult: ParsedSheetResult['rows'] = [];

    // 1. Verify Title Metadata
    const titleVal = cellToText(sheet.getRow(1).getCell(1).value).trim();
    const expectedTitlePrefix = `BẢNG KẾT QUẢ ĐÁNH GIÁ MÔN ${expectedSubjectName.toUpperCase()} LỚP ${className}`;
    if (!titleVal.startsWith(expectedTitlePrefix)) {
      throw new BadRequestException(
        `Tiêu đề của sheet "${className}" không hợp lệ. Phải bắt đầu bằng: "${expectedTitlePrefix}"`,
      );
    }

    // 2. Verify Subtitle Metadata
    const subVal = cellToText(sheet.getRow(2).getCell(1).value).trim();
    const expectedSub = `${semesterLabel} - Năm học ${expectedAcademicYearName}`;
    if (subVal !== expectedSub) {
      throw new BadRequestException(
        `Thông tin niên khóa/học kỳ tại tiêu đề sheet "${className}" không khớp. Mong đợi: "${expectedSub}", Nhận được: "${subVal}"`,
      );
    }

    // 3. Match Header Column Index
    const row3 = sheet.getRow(3);
    const row4 = sheet.getRow(4);

    const staticColsBefore = 3;
    const colSTT = 1;
    const colCode = 2;
    const colName = 3;

    if (
      cellToText(row3.getCell(colSTT)).trim().toUpperCase() !== 'STT' ||
      cellToText(row3.getCell(colCode)).trim().toUpperCase() !==
        'MÃ HỌC SINH' ||
      cellToText(row3.getCell(colName)).trim().toUpperCase() !== 'HỌ VÀ TÊN'
    ) {
      throw new BadRequestException(
        `Cấu trúc cột đầu (STT, Mã học sinh, Họ và tên) của sheet "${className}" bị sai`,
      );
    }

    const freqStartCol = staticColsBefore + 1;
    const freqEndCol = staticColsBefore + frequentScoreCount;

    // Verify ĐĐGTX Header
    if (frequentScoreCount > 0) {
      if (
        cellToText(row3.getCell(freqStartCol)).trim().toUpperCase() !== 'ĐĐGTX'
      ) {
        throw new BadRequestException(
          `Cột điểm đánh giá thường xuyên (ĐĐGTX) của sheet "${className}" bị sai vị trí`,
        );
      }
      for (let i = 0; i < frequentScoreCount; i++) {
        const c = freqStartCol + i;
        if (cellToText(row4.getCell(c)).trim() !== String(i + 1)) {
          throw new BadRequestException(
            `Đánh số cột ĐĐGTX hàng 4 trong sheet "${className}" không hợp lệ`,
          );
        }
      }
    }

    const midtermCol = freqEndCol + 1;
    const finalCol = midtermCol + 1;
    const avgCol = finalCol + 1;
    const remarkCol = avgCol + 1;

    if (cellToText(row3.getCell(midtermCol)).trim().toUpperCase() !== 'ĐĐGGK') {
      throw new BadRequestException(
        `Cột ĐĐGGK của sheet "${className}" bị sai vị trí`,
      );
    }
    if (cellToText(row3.getCell(finalCol)).trim().toUpperCase() !== 'ĐĐGCK') {
      throw new BadRequestException(
        `Cột ĐĐGCK của sheet "${className}" bị sai vị trí`,
      );
    }
    if (
      !cellToText(row3.getCell(avgCol)).trim().toUpperCase().startsWith('TBM')
    ) {
      throw new BadRequestException(
        `Cột TBM của sheet "${className}" bị sai vị trí`,
      );
    }
    if (
      cellToText(row3.getCell(remarkCol)).trim().toUpperCase() !== 'NHẬN XÉT'
    ) {
      throw new BadRequestException(
        `Cột Nhận xét của sheet "${className}" bị sai vị trí`,
      );
    }

    // 4. Process Rows starting from row 5
    const totalRows = sheet.rowCount;
    for (let r = 5; r <= totalRows; r++) {
      const row = sheet.getRow(r);
      const studentCode = cellToText(row.getCell(colCode)).trim();
      const fullName = cellToText(row.getCell(colName)).trim();

      // Check if row is empty
      let hasValue = false;
      row.eachCell((cell) => {
        if (
          cell.value !== null &&
          cell.value !== undefined &&
          cell.value !== ''
        ) {
          hasValue = true;
        }
      });

      if (!hasValue || (!studentCode && !fullName)) {
        continue;
      }

      if (!studentCode) {
        sheetRowsResult.push({
          rowIndex: r,
          studentCode: '',
          fullName,
          data: null,
          error: 'Mã học sinh không được để trống',
        });
        continue;
      }

      const errors: string[] = [];

      // Check formula injection
      for (let c = colCode; c <= remarkCol; c++) {
        // Skip TBM cell because it has the formula built by us
        if (c === avgCol) continue;

        const val = row.getCell(c).value;
        const textVal = cellToText(val);
        if (isFormulaPattern(textVal)) {
          errors.push(
            `Cột thứ ${c} chứa ký tự công thức không hợp lệ (=, +, -, @)`,
          );
        }
      }

      // Parse frequent scores
      const frequentScores: (number | null)[] = [];
      for (let i = 0; i < frequentScoreCount; i++) {
        const c = freqStartCol + i;
        const cellValue = row.getCell(c).value;
        const score = parseScoreCell(
          cellValue,
          evaluationType,
          errors,
          `TX ${i + 1}`,
        );
        frequentScores.push(score);
      }

      // Parse Midterm
      const midtermScore = parseScoreCell(
        row.getCell(midtermCol).value,
        evaluationType,
        errors,
        'GK',
      );
      // Parse Final
      const finalScore = parseScoreCell(
        row.getCell(finalCol).value,
        evaluationType,
        errors,
        'CK',
      );

      // Parse Remark comment
      const remark = cellToText(row.getCell(remarkCol)).trim() || null;

      if (errors.length > 0) {
        sheetRowsResult.push({
          rowIndex: r,
          studentCode,
          fullName,
          data: null,
          error: errors.join('; '),
        });
      } else {
        sheetRowsResult.push({
          rowIndex: r,
          studentCode,
          fullName,
          data: {
            student_code: studentCode,
            full_name: fullName,
            frequent_scores: frequentScores,
            score_midterm: midtermScore,
            score_final: finalScore,
            remark,
          },
          error: null,
        });
      }
    }

    results.push({
      className,
      rows: sheetRowsResult,
    });
  }

  return results;
}

/**
 * Helper to parse and validate a grade cell
 */
function parseScoreCell(
  value: ExcelJS.CellValue,
  evaluationType: EvaluationType,
  errors: string[],
  columnName: string,
): number | null {
  const text = cellToText(value).trim();
  if (!text) return null;

  if (evaluationType === EvaluationType.SCORE) {
    const num = parseFloat(text);
    if (isNaN(num)) {
      errors.push(`Điểm ${columnName} phải là số thực hợp lệ`);
      return null;
    }
    if (num < 0 || num > 10) {
      errors.push(`Điểm ${columnName} phải nằm trong khoảng [0.0, 10.0]`);
      return null;
    }
    return Math.round(num * 10) / 10;
  } else {
    // REMARK evaluation
    const upperText = text.toUpperCase();
    if (upperText === 'Đ' || upperText === 'ĐẠT') {
      return 1.0; // PASS
    }
    if (upperText === 'CĐ' || upperText === 'CHƯA ĐẠT') {
      return 0.0; // FAIL
    }
    errors.push(`Nhận xét ${columnName} phải là Đ (Đạt) hoặc CĐ (Chưa đạt)`);
    return null;
  }
}
