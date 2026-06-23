import * as ExcelJS from 'exceljs';
import { BadRequestException } from '@nestjs/common';
import {
  Gender,
  parseGenderFromLabel,
  parseEthnicityFromLabel,
} from '../enums/index.enum';
import { CreateStudentDto } from '../../dtos/teacher-book.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

/**
 * Safely converts an ExcelJS CellValue to a plain string.
 * ExcelJS's CellValue is a complex union of primitives and rich objects.
 * Uses explicit any cast since ExcelJS internal types are not fully exported.
 */
/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
export function cellToText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value instanceof Date) {
    const day = String(value.getDate()).padStart(2, '0');
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const year = value.getFullYear();
    return `${day}/${month}/${year}`;
  }
  const v = value as any;
  if (Array.isArray(v?.richText)) {
    return v.richText.map((rt: { text: string }) => rt.text).join('');
  }
  if (typeof v?.text === 'string') return v.text;
  if (typeof v?.result === 'string') return v.result;
  if (typeof v?.result === 'number' || typeof v?.result === 'boolean') {
    return String(v.result);
  }
  return '';
}

/**
 * Converts an ExcelJS CellValue to a Date object safely.
 * Handles Date objects, DD/MM/YYYY strings, and Excel serial date numbers.
 */
export function cellToDate(value: ExcelJS.CellValue): Date | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === 'string') {
    const cleaned = value.trim();
    if (!cleaned) return null;

    // Check for DD/MM/YYYY or DD-MM-YYYY format
    const match = cleaned.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (match) {
      const day = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1; // 0-indexed month
      const year = parseInt(match[3], 10);

      const d = new Date(year, month, day);
      if (
        d.getFullYear() === year &&
        d.getMonth() === month &&
        d.getDate() === day
      ) {
        return d;
      }
      return null;
    }

    const d = new Date(cleaned);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'number') {
    // Excel date serial (days since 1899-12-30)
    if (value > 25000 && value < 60000) {
      const d = new Date((value - 25569) * 86400 * 1000);
      return isNaN(d.getTime()) ? null : d;
    }
  }
  const v = value as any;
  if (v && typeof v.result !== 'undefined') {
    return cellToDate(v.result as ExcelJS.CellValue);
  }
  return null;
}
/* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */

// ---------------------------------------------------------------------------
// Column definitions
// ---------------------------------------------------------------------------

export interface ExcelColumnDef {
  key: keyof CreateStudentDto;
  header: string;
  required: boolean;
  example: string;
  width: number;
}

/**
 * All columns in display order.
 * Required columns always appear first and cannot be excluded.
 * Optional columns are included by default but can be excluded via query param.
 */
export const EXCEL_COLUMNS: ExcelColumnDef[] = [
  // Required
  {
    key: 'full_name',
    header: 'Họ và tên (*)',
    required: true,
    example: 'Nguyễn Văn A',
    width: 28,
  },
  {
    key: 'gender',
    header: 'Giới tính (*)',
    required: true,
    example: 'Nam',
    width: 14,
  },
  {
    key: 'parent_name',
    header: 'Tên phụ huynh (*)',
    required: true,
    example: 'Nguyễn Văn B',
    width: 28,
  },
  {
    key: 'parent_phone',
    header: 'SĐT phụ huynh (*)',
    required: true,
    example: '0901234567',
    width: 20,
  },
  // Optional (selected by default)
  {
    key: 'date_of_birth',
    header: 'Ngày sinh',
    required: false,
    example: '15/09/2008',
    width: 16,
  },
  {
    key: 'ethnicity',
    header: 'Dân tộc',
    required: false,
    example: 'Kinh',
    width: 14,
  },
  {
    key: 'phone',
    header: 'SĐT học sinh',
    required: false,
    example: '0909123456',
    width: 18,
  },
  {
    key: 'national_id',
    header: 'Số CCCD',
    required: false,
    example: '079123456789',
    width: 18,
  },
  {
    key: 'province_code',
    header: 'Tỉnh/Thành phố',
    required: false,
    example: 'Hà Nội',
    width: 20,
  },
  {
    key: 'ward_code',
    header: 'Phường/Xã',
    required: false,
    example: 'Phường Dịch Vọng',
    width: 20,
  },
  {
    key: 'street',
    header: 'Địa chỉ chi tiết',
    required: false,
    example: 'Số 1, đường ABC',
    width: 26,
  },
];

/** Keys of all optional columns (used as the default selection) */
export const OPTIONAL_COLUMN_KEYS: string[] = EXCEL_COLUMNS.filter(
  (c) => !c.required,
).map((c) => c.key);

// ---------------------------------------------------------------------------
// Build Excel template buffer
// ---------------------------------------------------------------------------

/**
 * Builds an Excel template file (.xlsx) with styled headers and an example row.
 *
 * @param excludedOptionals - list of optional column keys to EXCLUDE from the template.
 *   If empty (default), all optional columns are included.
 */
export async function buildExcelTemplate(
  excludedOptionals: string[] = [],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'VDT-EduTranscript';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Danh sách học sinh');

  // Filter columns
  const selectedColumns = EXCEL_COLUMNS.filter(
    (col) => col.required || !excludedOptionals.includes(col.key as string),
  );

  // Set column widths & keys
  sheet.columns = selectedColumns.map((col) => ({
    key: col.key,
    width: col.width,
  }));

  // Row 1: Header
  const headerRow = sheet.addRow(selectedColumns.map((col) => col.header));
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1565C0' }, // deep blue
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFBBBBBB' } },
      left: { style: 'thin', color: { argb: 'FFBBBBBB' } },
      bottom: { style: 'thin', color: { argb: 'FFBBBBBB' } },
      right: { style: 'thin', color: { argb: 'FFBBBBBB' } },
    };
  });
  headerRow.height = 24;

  // Row 2: Example row (light yellow background)
  const exampleRow = sheet.addRow(selectedColumns.map((col) => col.example));
  exampleRow.eachCell((cell) => {
    cell.font = { italic: true, color: { argb: 'FF555555' }, size: 10 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFDE7' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFBBBBBB' } },
      left: { style: 'thin', color: { argb: 'FFBBBBBB' } },
      bottom: { style: 'thin', color: { argb: 'FFBBBBBB' } },
      right: { style: 'thin', color: { argb: 'FFBBBBBB' } },
    };
  });
  exampleRow.height = 20;

  // Row 3+: Empty data rows (white, with borders to guide input)
  for (let i = 0; i < 5; i++) {
    const dataRow = sheet.addRow(selectedColumns.map(() => ''));
    dataRow.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFBBBBBB' } },
        left: { style: 'thin', color: { argb: 'FFBBBBBB' } },
        bottom: { style: 'thin', color: { argb: 'FFBBBBBB' } },
        right: { style: 'thin', color: { argb: 'FFBBBBBB' } },
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
    });
    dataRow.height = 20;
  }

  // Freeze header row
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(new Uint8Array(arrayBuffer));
}

// ---------------------------------------------------------------------------
// Parse uploaded Excel buffer → CreateStudentDto[]
// ---------------------------------------------------------------------------

export interface ParsedExcelRow {
  rowIndex: number;
  dto: CreateStudentDto | null;
  error: string | null;
}

/**
 * Parses an uploaded .xlsx buffer into an array of CreateStudentDto.
 * Row 1 must be the header row (matching expected column headers).
 * Row 2 starts the data rows (M1 fix: do not skip row 2, let validation handle it).
 *
 * @throws BadRequestException if the header row doesn't match the expected columns.
 */
export async function parseExcelBuffer(
  buffer: Buffer,
  prisma: PrismaService,
): Promise<ParsedExcelRow[]> {
  const workbook = new ExcelJS.Workbook();
  try {
    // Node 22+ Buffer<ArrayBufferLike> is incompatible with ExcelJS's older Buffer typedef.
    // @ts-expect-error TS2345: Node22 Buffer<T> generic vs ExcelJS Buffer type mismatch
    await workbook.xlsx.load(buffer);
  } catch {
    throw new BadRequestException(
      'File Excel không đúng định dạng hoặc đã bị hỏng',
    );
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new BadRequestException('File Excel không hợp lệ hoặc rỗng');
  }

  // Validate header row (row 1)
  const headerRow = sheet.getRow(1);
  const actualHeaders: string[] = [];
  const colCount = sheet.columnCount;
  for (let i = 1; i <= colCount; i++) {
    actualHeaders.push(cellToText(headerRow.getCell(i).value).trim());
  }

  // Check expected vs actual headers (Fix C1)
  const REQUIRED_HEADERS = EXCEL_COLUMNS.filter((c) => c.required).map(
    (c) => c.header,
  );
  const ALL_KNOWN_HEADERS = EXCEL_COLUMNS.map((c) => c.header);

  const missingRequired = REQUIRED_HEADERS.filter(
    (h) => !actualHeaders.includes(h),
  );
  const unknownColumns = actualHeaders.filter(
    (h) => !ALL_KNOWN_HEADERS.includes(h),
  );

  if (missingRequired.length > 0 || unknownColumns.length > 0) {
    const parts: string[] = [];
    if (missingRequired.length > 0) {
      parts.push(
        `Thiếu cột bắt buộc: ${missingRequired.map((h) => `"${h}"`).join(', ')}`,
      );
    }
    if (unknownColumns.length > 0) {
      parts.push(
        `Cột không hợp lệ: ${unknownColumns.map((h) => `"${h}"`).join(', ')}`,
      );
    }
    throw new BadRequestException(
      `Header file Excel không khớp với template. ${parts.join('. ')}`,
    );
  }

  const results: ParsedExcelRow[] = [];
  const totalRows = sheet.rowCount;

  // Row 1 = header, Row 2 = data/example (Fix M1: rowIndex starts at 2)
  for (let rowIndex = 2; rowIndex <= totalRows; rowIndex++) {
    const row = sheet.getRow(rowIndex);

    // Skip completely empty rows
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
    if (!hasValue) continue;

    const raw: Record<string, ExcelJS.CellValue> = {};
    row.eachCell((cell, colNumber) => {
      const header = actualHeaders[colNumber - 1];
      if (header) {
        raw[header] = cell.value;
      }
    });

    // Detect and skip the template's example row (Nguyễn Văn A, etc.) if untouched
    let isExampleRow = true;
    for (const col of EXCEL_COLUMNS) {
      if (raw[col.header] !== undefined) {
        const val = cellToText(raw[col.header]).trim();
        if (val !== col.example) {
          isExampleRow = false;
          break;
        }
      }
    }
    if (isExampleRow) continue;

    // Build DTO and validate required fields
    const errors: string[] = [];

    const full_name = cellToText(raw['Họ và tên (*)']).trim();
    if (!full_name) errors.push('Họ và tên không được để trống');

    // Robust gender parsing: supports Vietnamese 'Nam'/'Nữ' and English 'MALE'/'FEMALE'
    const genderRaw = cellToText(raw['Giới tính (*)']).trim();
    let gender: Gender | undefined;
    if (!genderRaw) {
      errors.push('Giới tính không được để trống');
    } else {
      gender = parseGenderFromLabel(genderRaw);
      if (!gender) {
        errors.push('Giới tính phải là Nam, Nữ hoặc MALE, FEMALE');
      }
    }

    // Type-aware parse for date_of_birth (Fix H2, C2 & DD/MM/YYYY update)
    const dobVal = raw['Ngày sinh'];
    let date_of_birth: Date | undefined;
    if (
      dobVal !== undefined &&
      dobVal !== null &&
      cellToText(dobVal).trim() !== ''
    ) {
      const parsed = cellToDate(dobVal);
      if (!parsed) {
        errors.push(
          `Ngày sinh không hợp lệ: "${cellToText(dobVal)}" (định dạng: DD/MM/YYYY)`,
        );
      } else {
        date_of_birth = parsed;
      }
    }

    const parent_name = cellToText(raw['Tên phụ huynh (*)']).trim();
    if (!parent_name) errors.push('Tên phụ huynh không được để trống');

    let parent_phone = cellToText(raw['SĐT phụ huynh (*)']).trim();
    if (!parent_phone) {
      errors.push('SĐT phụ huynh không được để trống');
    } else if (parent_phone.length === 9 && /^\d+$/.test(parent_phone)) {
      parent_phone = '0' + parent_phone;
    }

    // Resolve administrative names to database codes (case-insensitive)
    let province_code: string | undefined;
    const provinceName = cellToText(raw['Tỉnh/Thành phố']).trim();
    if (provinceName) {
      const normProv = provinceName
        .toLowerCase()
        .replace(/^(tỉnh|thành phố)\s+/i, '')
        .trim();
      const provMatch = await prisma.province.findFirst({
        where: {
          OR: [
            { name: { equals: provinceName, mode: 'insensitive' } },
            { full_name: { equals: provinceName, mode: 'insensitive' } },
            { name: { contains: normProv, mode: 'insensitive' } },
          ],
        },
      });
      if (provMatch) {
        province_code = provMatch.code;
      } else {
        errors.push(`Không tìm thấy Tỉnh/Thành phố "${provinceName}"`);
      }
    }

    let ward_code: string | undefined;
    const wardName = cellToText(raw['Phường/Xã']).trim();
    if (wardName && province_code) {
      const normWard = wardName
        .toLowerCase()
        .replace(/^(phường|xã|thị trấn)\s+/i, '')
        .trim();
      const wardMatch = await prisma.ward.findFirst({
        where: {
          province_code,
          OR: [
            { name: { equals: wardName, mode: 'insensitive' } },
            { full_name: { equals: wardName, mode: 'insensitive' } },
            { name: { contains: normWard, mode: 'insensitive' } },
          ],
        },
      });
      if (wardMatch) {
        ward_code = wardMatch.code;
      } else {
        errors.push(
          `Không tìm thấy Phường/Xã "${wardName}" thuộc Tỉnh/Thành phố đã chọn`,
        );
      }
    }

    if (errors.length > 0) {
      results.push({
        rowIndex,
        dto: null,
        error: errors.join('; '),
      });
      continue;
    }

    // Auto-pad leading zero for phones and CCCD if cut off by Excel formatting
    let phone = cellToText(raw['SĐT học sinh']).trim() || undefined;
    if (phone && phone.length === 9 && /^\d+$/.test(phone)) {
      phone = '0' + phone;
    }

    let national_id = cellToText(raw['Số CCCD']).trim() || undefined;
    if (national_id && national_id.length === 11 && /^\d+$/.test(national_id)) {
      national_id = '0' + national_id;
    }

    const dto: CreateStudentDto = {
      full_name,
      gender: gender as Gender,
      date_of_birth,
      parent_name,
      parent_phone,
      ethnicity: parseEthnicityFromLabel(cellToText(raw['Dân tộc'])),
      phone,
      national_id,
      province_code,
      ward_code,
      street: cellToText(raw['Địa chỉ chi tiết']).trim() || undefined,
    };

    // Manual validation of CreateStudentDto
    const dtoInstance = plainToInstance(CreateStudentDto, dto);
    const validationErrors = await validate(dtoInstance);
    if (validationErrors.length > 0) {
      const messages = validationErrors
        .map((e) => Object.values(e.constraints || {}).join(', '))
        .join('; ');
      results.push({
        rowIndex,
        dto: null,
        error: messages,
      });
      continue;
    }

    results.push({ rowIndex, dto, error: null });
  }

  return results;
}
