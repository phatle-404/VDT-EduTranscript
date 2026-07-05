import * as ExcelJS from 'exceljs';
import { BadRequestException } from '@nestjs/common';
import {
  Gender,
  parseGenderFromLabel,
  parseEthnicityFromLabel,
  ETHNICITY_LABEL_MAP,
} from '../../enums/index.enum';
import { CreateStudentDto } from '../../../modules/teacher-book/dto/teacher-book.dto';
import { PrismaService } from '../../../prisma/prisma.service';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { normalizePhone, normalizeNationalId } from '../crypto.util';
import { EXCEL_DATE_SERIAL_MIN, EXCEL_DATE_SERIAL_MAX } from '../../constants';

/**
 * Safely converts an ExcelJS CellValue to a plain string.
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
 */
export function cellToDate(value: ExcelJS.CellValue): Date | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === 'string') {
    const cleaned = value.trim();
    if (!cleaned) return null;

    const match = cleaned.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (match) {
      const day = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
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
    if (value > EXCEL_DATE_SERIAL_MIN && value < EXCEL_DATE_SERIAL_MAX) {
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
  key: string;
  header: string;
  required: boolean;
  example: string;
  width: number;
  note: string;
}

export const EXCEL_COLUMNS: ExcelColumnDef[] = [
  {
    key: 'stt',
    header: 'STT',
    required: false,
    example: '1',
    width: 8,
    note: 'Số thứ tự của học sinh trong danh sách.',
  },
  {
    key: 'student_code',
    header: 'Mã học sinh',
    required: false,
    example: '251000001',
    width: 16,
    note: 'Mã số học sinh (để trống khi Thêm mới, bắt buộc khi Cập nhật).',
  },
  {
    key: 'full_name',
    header: 'Họ và tên học sinh (*)',
    required: true,
    example: 'NGUYỄN VĂN A',
    width: 28,
    note: 'Nhập họ và tên đầy đủ của học sinh. Hệ thống sẽ tự động in hoa.',
  },
  {
    key: 'gender',
    header: 'Giới tính (*)',
    required: true,
    example: 'x',
    width: 14,
    note: 'Chọn x nếu là Nữ, bỏ trống nếu là Nam.',
  },
  {
    key: 'date_of_birth',
    header: 'Ngày sinh',
    required: false,
    example: '15/09/2008',
    width: 16,
    note: 'Nhập ngày sinh dạng DD/MM/YYYY (ví dụ: 15/09/2008).',
  },
  {
    key: 'ethnicity',
    header: 'Dân tộc',
    required: false,
    example: 'Kinh',
    width: 14,
    note: 'Chọn dân tộc từ hộp thoại.',
  },
  {
    key: 'phone',
    header: 'SĐT học sinh',
    required: false,
    example: '0909123456',
    width: 18,
    note: 'Số điện thoại của học sinh (gồm 10 chữ số).',
  },
  {
    key: 'national_id',
    header: 'Số CCCD',
    required: false,
    example: '079123456789',
    width: 18,
    note: 'Số Căn cước công dân của học sinh (gồm 12 chữ số).',
  },
  {
    key: 'province_code',
    header: 'Tỉnh/Thành phố',
    required: false,
    example: 'Hà Nội',
    width: 20,
    note: 'Nhập Tên Tỉnh/Thành phố hoặc mã số (tra cứu tại tab TinhThanh).',
  },
  {
    key: 'ward_code',
    header: 'Phường/Xã',
    required: false,
    example: 'Phường Dịch Vọng',
    width: 20,
    note: 'Nhập Tên Phường/Xã hoặc mã số (tra cứu tại tab XaPhuong).',
  },
  {
    key: 'street',
    header: 'Địa chỉ chi tiết',
    required: false,
    example: 'Số 1, đường ABC',
    width: 26,
    note: 'Nhập số nhà, ngõ/ngách, tên đường/phố.',
  },
  {
    key: 'parent_name',
    header: 'Tên phụ huynh (*)',
    required: true,
    example: 'Nguyễn Văn B',
    width: 28,
    note: 'Họ tên cha/mẹ hoặc người giám hộ hợp pháp.',
  },
  {
    key: 'parent_phone',
    header: 'SĐT phụ huynh (*)',
    required: true,
    example: '0901234567',
    width: 20,
    note: 'Số điện thoại liên lạc của phụ huynh (gồm 10 chữ số).',
  },
];

export interface ExistingStudentTemplateData {
  student_code?: string;
  full_name?: string;
  gender?: string;
  date_of_birth?: Date | string | null;
  ethnicity?: string | null;
  phone?: string;
  national_id?: string;
  province_code?: string;
  ward_code?: string;
  street?: string;
  parent_name?: string;
  parent_phone?: string;
  province?: { full_name: string } | null;
  ward?: { full_name: string } | null;
}

export interface ProvinceTemplateData {
  code: string;
  name: string;
  full_name: string | null;
}

export interface WardTemplateData {
  code: string;
  name: string;
  full_name: string | null;
  province_code: string | null;
  province?: {
    full_name?: string | null;
    name?: string | null;
  } | null;
}

// ---------------------------------------------------------------------------
// Build Excel template buffer
// ---------------------------------------------------------------------------

export async function buildExcelTemplate(
  className = '10A1',
  academicYearName = '2025-2026',
  existingStudents: ExistingStudentTemplateData[] = [],
  provinces: ProvinceTemplateData[] = [],
  wards: WardTemplateData[] = [],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'VDT-EduTranscript';
  workbook.created = new Date();

  buildGuideSheet(workbook);
  buildDataSheet(workbook, className, academicYearName, existingStudents);
  buildEthnicitySheet(workbook);
  const groupedWards = buildWardSheet(workbook, wards);
  buildProvinceSheet(workbook, provinces, groupedWards);

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(new Uint8Array(arrayBuffer));
}

// ---------------------------------------------------------------------------
// Sheet builders (private helpers for buildExcelTemplate)
// ---------------------------------------------------------------------------

function buildGuideSheet(workbook: ExcelJS.Workbook): void {
  const guideSheet = workbook.addWorksheet('HuongDanChung');
  guideSheet.views = [{ showGridLines: true }];

  guideSheet.mergeCells('A1:D1');
  const titleRow = guideSheet.getRow(1);
  titleRow.height = 35;
  const titleCell = titleRow.getCell(1);
  titleCell.value = 'HƯỚNG DẪN NHẬP LIỆU DANH SÁCH HỌC SINH';
  titleCell.font = { bold: true, size: 16, color: { argb: 'FF37474F' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  guideSheet.mergeCells('A2:D2');
  const subtitleRow = guideSheet.getRow(2);
  subtitleRow.height = 24;
  const subtitleCell = subtitleRow.getCell(1);
  subtitleCell.value =
    'Thầy cô vui lòng đọc kỹ hướng dẫn này trước khi nhập dữ liệu để tránh xảy ra lỗi khi import.';
  subtitleCell.font = { italic: true, size: 10, color: { argb: 'FF78909C' } };
  subtitleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const guideHeaders = [
    'STT',
    'Tên cột dữ liệu',
    'Bắt buộc',
    'Hướng dẫn nhập / Quy ước định dạng',
  ];
  const guideHeaderRow = guideSheet.addRow(guideHeaders);
  guideHeaderRow.height = 24;
  guideHeaderRow.eachCell((cell, colIndex) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF37474F' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: colIndex === 4 ? 'left' : 'center',
    };
  });

  const guideRows = [
    [
      '1',
      'Mã học sinh',
      'Không',
      'Để trống khi thêm mới học sinh. Bắt buộc nhập khi chọn chế độ "Cập nhật" để định danh học sinh cần cập nhật.',
    ],
    [
      '2',
      'Họ và tên học sinh (*)',
      'Có',
      'Họ tên đầy đủ của học sinh. Tên học sinh sẽ tự động được viết IN HOA khi lưu vào hệ thống.',
    ],
    [
      '3',
      'Giới tính (*)',
      'Có',
      'Nhập chữ "x" hoặc "X" nếu là Nữ; để trống hoặc nhập khác nếu là Nam.',
    ],
    [
      '4',
      'Ngày sinh',
      'Không',
      'Nhập theo định dạng ngày/tháng/năm (ví dụ: 15/09/2008). Tránh nhập sai định dạng hoặc chuỗi văn bản không hợp lệ.',
    ],
    [
      '5',
      'Dân tộc',
      'Không',
      'Chọn từ danh mục dropdown trong Excel (ví dụ: Kinh, Tày, Thái...). Hạn chế gõ tay để tránh sai sót danh mục.',
    ],
    [
      '6',
      'SĐT học sinh',
      'Không',
      'Nhập số điện thoại của học sinh gồm đúng 10 chữ số (ví dụ: 0909123456).',
    ],
    [
      '7',
      'Số CCCD',
      'Không',
      'Nhập số Căn cước công dân của học sinh gồm đúng 12 chữ số (ví dụ: 079123456789).',
    ],
    [
      '8',
      'Tỉnh/Thành phố',
      'Không',
      'Nhập tên Tỉnh/Thành phố (ví dụ: Hà Nội, Hồ Chí Minh) hoặc nhập Mã code (ví dụ: 01, 79). Xem danh sách tại tab "TinhThanh".',
    ],
    [
      '9',
      'Phường/Xã',
      'Không',
      'Nhập tên Phường/Xã hoặc nhập Mã code. Phải đúng với Tỉnh/Thành phố đã chọn. Xem danh sách tại tab "XaPhuong".',
    ],
    [
      '10',
      'Địa chỉ chi tiết',
      'Không',
      'Nhập số nhà, tên đường, thôn/xóm nơi học sinh thường trú.',
    ],
    [
      '11',
      'Tên phụ huynh (*)',
      'Có',
      'Họ và tên của cha/mẹ hoặc người giám hộ hợp pháp của học sinh.',
    ],
    [
      '12',
      'SĐT phụ huynh (*)',
      'Có',
      'Số điện thoại liên lạc của phụ huynh gồm đúng 10 chữ số.',
    ],
  ];

  guideRows.forEach((r) => {
    const row = guideSheet.addRow(r);
    row.height = 24;
    row.eachCell((cell, colIndex) => {
      cell.alignment = {
        vertical: 'middle',
        horizontal: colIndex === 4 ? 'left' : 'center',
      };
      cell.font = { size: 10 };
      if (colIndex === 3) {
        cell.font = {
          bold: true,
          color: { argb: r[2] === 'Có' ? 'FFC62828' : 'FF455A64' },
        };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        left: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        bottom: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        right: { style: 'thin', color: { argb: 'FFCFD8DC' } },
      };
    });
  });

  guideSheet.getColumn(1).width = 8;
  guideSheet.getColumn(2).width = 24;
  guideSheet.getColumn(3).width = 12;
  guideSheet.getColumn(4).width = 80;
}

function buildDataSheet(
  workbook: ExcelJS.Workbook,
  className: string,
  academicYearName: string,
  existingStudents: ExistingStudentTemplateData[],
): void {
  const sheet = workbook.addWorksheet('Danh sách học sinh');
  sheet.views = [{ showGridLines: true, state: 'frozen', ySplit: 3 }];

  sheet.columns = EXCEL_COLUMNS.map((col) => ({
    key: col.key,
    width: col.width,
  }));

  sheet.mergeCells(1, 1, 1, EXCEL_COLUMNS.length);
  const dataTitleRow = sheet.getRow(1);
  dataTitleRow.height = 30;
  const dataTitleCell = dataTitleRow.getCell(1);
  dataTitleCell.value = `DANH SÁCH HỌC SINH LỚP ${className.toUpperCase()} - NIÊN KHÓA ${academicYearName}`;
  dataTitleCell.font = { bold: true, size: 13, color: { argb: 'FF1565C0' } };
  dataTitleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  sheet.mergeCells(2, 1, 2, EXCEL_COLUMNS.length);
  const helpRow = sheet.getRow(2);
  helpRow.height = 22;
  const helpCell = helpRow.getCell(1);
  helpCell.value =
    '* Thầy cô xem hướng dẫn nhập trên tiêu đề mỗi cột. Các cột tiêu đề màu đỏ là bắt buộc nhập';
  helpCell.font = {
    italic: true,
    bold: true,
    size: 10,
    color: { argb: 'FFC62828' },
  };
  helpCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const headerRow = sheet.addRow(EXCEL_COLUMNS.map((col) => col.header));
  headerRow.height = 24;
  headerRow.eachCell((cell, colNum) => {
    const colDef = EXCEL_COLUMNS[colNum - 1];
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: colDef.required ? 'FFD32F2F' : 'FF1976D2' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFB0BEC5' } },
      left: { style: 'thin', color: { argb: 'FFB0BEC5' } },
      bottom: { style: 'medium', color: { argb: 'FF37474F' } },
      right: { style: 'thin', color: { argb: 'FFB0BEC5' } },
    };
    cell.note = colDef.note;
  });

  const exampleRowData = EXCEL_COLUMNS.map((col) => col.example);
  const exampleRow = sheet.addRow(exampleRowData);
  exampleRow.height = 20;
  exampleRow.eachCell((cell) => {
    cell.font = { italic: true, color: { argb: 'FF555555' }, size: 9 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFDE7' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCFD8DC' } },
      left: { style: 'thin', color: { argb: 'FFCFD8DC' } },
      bottom: { style: 'thin', color: { argb: 'FFCFD8DC' } },
      right: { style: 'thin', color: { argb: 'FFCFD8DC' } },
    };
  });

  if (existingStudents && existingStudents.length > 0) {
    existingStudents.forEach((student, idx) => {
      const rowData = EXCEL_COLUMNS.map((col) => {
        if (col.key === 'stt') return idx + 1;
        if (col.key === 'student_code') return student.student_code || '';
        if (col.key === 'full_name') return student.full_name || '';
        if (col.key === 'gender') return student.gender === 'FEMALE' ? 'x' : '';
        if (col.key === 'date_of_birth') {
          if (!student.date_of_birth) return '';
          const d = new Date(student.date_of_birth);
          return isNaN(d.getTime()) ? '' : d;
        }
        if (col.key === 'ethnicity') return student.ethnicity || '';
        if (col.key === 'phone') return student.phone || '';
        if (col.key === 'national_id') return student.national_id || '';
        if (col.key === 'province_code')
          return student.province?.full_name || student.province_code || '';
        if (col.key === 'ward_code')
          return student.ward?.full_name || student.ward_code || '';
        if (col.key === 'street') return student.street || '';
        if (col.key === 'parent_name') return student.parent_name || '';
        if (col.key === 'parent_phone') return student.parent_phone || '';
        return '';
      });

      const dataRow = sheet.addRow(rowData);
      dataRow.height = 20;
      dataRow.eachCell((cell, colNum) => {
        const colDef = EXCEL_COLUMNS[colNum - 1];
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
        cell.font = { size: 10 };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          left: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          bottom: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          right: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        };
        if (colDef.key === 'date_of_birth' && cell.value instanceof Date) {
          cell.numFmt = 'dd/mm/yyyy';
        }
      });
    });
  } else {
    for (let i = 1; i <= 5; i++) {
      const rowData = EXCEL_COLUMNS.map((col) => {
        if (col.key === 'stt') return i;
        return '';
      });
      const emptyRow = sheet.addRow(rowData);
      emptyRow.height = 20;
      emptyRow.eachCell((cell) => {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
        cell.font = { size: 10 };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          left: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          bottom: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          right: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        };
      });
    }
  }
}

function buildEthnicitySheet(workbook: ExcelJS.Workbook): void {
  const ethLabels = Object.keys(ETHNICITY_LABEL_MAP);
  const ethSheet = workbook.addWorksheet('DanhMucDanToc');
  ethLabels.forEach((label, idx) => {
    ethSheet.getCell(idx + 1, 1).value = label;
  });
  ethSheet.state = 'hidden';

  const dataSheet = workbook.getWorksheet('Danh sách học sinh');
  if (!dataSheet) return;
  const ethnicityColIndex =
    EXCEL_COLUMNS.findIndex((c) => c.key === 'ethnicity') + 1;
  const totalRowsLimit = Math.max(dataSheet.rowCount + 50, 200);
  for (let r = 5; r <= totalRowsLimit; r++) {
    dataSheet.getCell(r, ethnicityColIndex).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['=DanhMucDanToc!$A$1:$A$55'],
    };
  }
}

function buildWardSheet(
  workbook: ExcelJS.Workbook,
  wards: WardTemplateData[],
): Map<string, WardTemplateData[]> {
  const wardSheet = workbook.addWorksheet('XaPhuong');
  wardSheet.views = [{ showGridLines: true }];

  wardSheet.mergeCells('A1:D1');
  const wardTitleRow = wardSheet.getRow(1);
  wardTitleRow.height = 30;
  const wardTitleCell = wardTitleRow.getCell(1);
  wardTitleCell.value = 'DANH MỤC PHƯỜNG XÃ THỊ TRẤN';
  wardTitleCell.font = { bold: true, size: 12, color: { argb: 'FF2E7D32' } };
  wardTitleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const wardHeaders = [
    'STT',
    'Tỉnh/Thành phố',
    'Mã Phường/Xã',
    'Tên Phường/Xã',
  ];
  const wardHeaderRow = wardSheet.addRow(wardHeaders);
  wardHeaderRow.height = 24;
  wardHeaderRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2E7D32' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  const groupedWards = new Map<string, WardTemplateData[]>();
  wards.forEach((w) => {
    const key = w.province_code || 'UNKNOWN';
    if (!groupedWards.has(key)) groupedWards.set(key, []);
    groupedWards.get(key)!.push(w);
  });

  let wardRowNum = 3;
  groupedWards.forEach((provinceWards, provinceCode) => {
    const startRow = wardRowNum;
    const provinceName =
      provinceWards[0]?.province?.full_name ||
      provinceWards[0]?.province?.name ||
      provinceCode;

    provinceWards.forEach((w, idx) => {
      const row = wardSheet.addRow([
        wardRowNum - 2,
        idx === 0 ? provinceName : '',
        w.code,
        w.full_name || w.name,
      ]);
      row.height = 20;
      row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(2).alignment = { vertical: 'middle', horizontal: 'left' };
      row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(3).numFmt = '@';
      row.getCell(4).alignment = { vertical: 'middle', horizontal: 'left' };
      row.eachCell((cell) => {
        cell.font = { size: 10 };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          left: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          bottom: { style: 'thin', color: { argb: 'FFCFD8DC' } },
          right: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        };
      });
      wardRowNum++;
    });

    const endRow = wardRowNum - 1;
    if (endRow > startRow) {
      wardSheet.mergeCells(startRow, 2, endRow, 2);
    }

    const mergedCell = wardSheet.getCell(startRow, 2);
    mergedCell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };
    mergedCell.font = { bold: true, size: 10 };
  });

  wardSheet.getColumn(1).width = 8;
  wardSheet.getColumn(2).width = 25;
  wardSheet.getColumn(3).width = 18;
  wardSheet.getColumn(4).width = 30;

  return groupedWards;
}

function buildProvinceSheet(
  workbook: ExcelJS.Workbook,
  provinces: ProvinceTemplateData[],
  groupedWards: Map<string, WardTemplateData[]>,
): void {
  const provSheet = workbook.addWorksheet('TinhThanh');
  provSheet.views = [{ showGridLines: true }];

  provSheet.mergeCells('A1:C1');
  const provTitleRow = provSheet.getRow(1);
  provTitleRow.height = 30;
  const provTitleCell = provTitleRow.getCell(1);
  provTitleCell.value = 'DANH MỤC TỈNH THÀNH PHỐ';
  provTitleCell.font = { bold: true, size: 12, color: { argb: 'FF1565C0' } };
  provTitleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  const provHeaders = ['STT', 'Mã Code', 'Tên Tỉnh/Thành phố'];
  const provHeaderRow = provSheet.addRow(provHeaders);
  provHeaderRow.height = 24;
  provHeaderRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1565C0' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  const provinceStartRowMap = new Map<string, number>();
  const tempRow = 3;
  groupedWards.forEach((_provinceWards, provinceCode) => {
    provinceStartRowMap.set(provinceCode, tempRow);
  });

  provinces.forEach((p, idx) => {
    const row = provSheet.addRow([idx + 1, p.code, p.full_name || p.name]);
    row.height = 20;
    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
    row.getCell(2).numFmt = '@';
    row.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };

    const startRow = provinceStartRowMap.get(p.code);
    const nameCell = row.getCell(3);
    if (startRow) {
      nameCell.value = {
        text: p.full_name || p.name,
        hyperlink: `#'XaPhuong'!B${startRow}`,
        tooltip: `Xem danh sách phường xã của ${p.full_name || p.name}`,
      };
      nameCell.font = {
        size: 10,
        color: { argb: 'FF1565C0' },
        underline: true,
      };
    }

    row.eachCell((cell) => {
      if (!cell.font || !cell.font.underline) {
        cell.font = { size: 10 };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        left: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        bottom: { style: 'thin', color: { argb: 'FFCFD8DC' } },
        right: { style: 'thin', color: { argb: 'FFCFD8DC' } },
      };
    });
  });

  provSheet.getColumn(1).width = 8;
  provSheet.getColumn(2).width = 15;
  provSheet.getColumn(3).width = 30;
}

// ---------------------------------------------------------------------------
// Parse uploaded Excel buffer → ParseExcelResult
// ---------------------------------------------------------------------------

export interface ParsedExcelRow {
  rowIndex: number;
  dto: CreateStudentDto | null;
  studentCode?: string;
  error: string | null;
}

export interface ParseExcelResult {
  className: string;
  academicYearName: string;
  rows: ParsedExcelRow[];
}

export async function parseExcelBuffer(
  buffer: Buffer,
  prisma: PrismaService,
): Promise<ParseExcelResult> {
  const workbook = new ExcelJS.Workbook();
  try {
    // @ts-expect-error TS2345: Node22 Buffer<T> generic vs ExcelJS Buffer type mismatch
    await workbook.xlsx.load(buffer);
  } catch {
    throw new BadRequestException(
      'File Excel không đúng định dạng hoặc đã bị hỏng',
    );
  }

  const sheet = workbook.getWorksheet('Danh sách học sinh');
  if (!sheet) {
    throw new BadRequestException(
      'Không tìm thấy sheet "Danh sách học sinh" trong file Excel',
    );
  }

  const titleVal = cellToText(sheet.getRow(1).getCell(1).value).trim();
  const regex =
    /DANH\s+SÁCH\s+HỌC\s+SINH\s+LỚP\s+(.+?)(?:\s*-\s*NIÊN\s+KHÓA\s+([\d\s-]+))?$/i;
  const match = titleVal.match(regex);

  if (!match) {
    throw new BadRequestException(
      "Tiêu đề hàng 1 của file Excel phải có định dạng 'DANH SÁCH HỌC SINH LỚP [Tên Lớp] - NIÊN KHÓA [Niên Khóa]'. Ví dụ: 'DANH SÁCH HỌC SINH LỚP 10A1 - NIÊN KHÓA 2025-2026'",
    );
  }

  const className = match[1].trim();
  const academicYearName = match[2] ? match[2].replace(/\s+/g, '').trim() : '';

  if (!academicYearName || !/^\d{4}-\d{4}$/.test(academicYearName)) {
    throw new BadRequestException(
      'Niên khóa trong tiêu đề phải có định dạng YYYY-YYYY (ví dụ: 2025-2026)',
    );
  }

  const headerRow = sheet.getRow(3);
  const headerColMap: Record<string, number> = {};
  for (let i = 1; i <= sheet.columnCount; i++) {
    const val = cellToText(headerRow.getCell(i).value).trim();
    if (val) {
      headerColMap[val] = i;
    }
  }

  const REQUIRED_HEADERS = EXCEL_COLUMNS.filter((c) => c.required).map(
    (c) => c.header,
  );
  const ALL_KNOWN_HEADERS = EXCEL_COLUMNS.map((c) => c.header);

  const missingRequired = REQUIRED_HEADERS.filter(
    (h) => !Object.keys(headerColMap).includes(h),
  );
  const unknownColumns = Object.keys(headerColMap).filter(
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

  // Pre-load province/ward data to avoid N+1 queries
  const allProvinces = await prisma.province.findMany();
  const provinceByCode = new Map(allProvinces.map((p) => [p.code, p]));
  const provinceByName = new Map(
    allProvinces.map((p) => [p.name.toLowerCase(), p]),
  );
  const provinceByFullName = new Map(
    allProvinces
      .filter((p) => p.full_name)
      .map((p) => [p.full_name.toLowerCase(), p]),
  );

  const allWards = await prisma.ward.findMany();
  const wardByCode = new Map(allWards.map((w) => [w.code, w]));
  const wardByName = new Map(
    allWards.map((w) => [`${w.province_code}:${w.name.toLowerCase()}`, w]),
  );
  const wardByFullName = new Map(
    allWards
      .filter((w) => w.full_name)
      .map((w) => [`${w.province_code}:${w.full_name!.toLowerCase()}`, w]),
  );

  const results: ParsedExcelRow[] = [];
  const totalRows = sheet.rowCount;

  for (let rowIndex = 5; rowIndex <= totalRows; rowIndex++) {
    const row = sheet.getRow(rowIndex);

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
    for (const [headerName, colIndex] of Object.entries(headerColMap)) {
      raw[headerName] = row.getCell(colIndex).value;
    }

    const errors: string[] = [];

    const hasFormula = (val?: string | null): boolean => {
      if (!val) return false;
      return /^[=+\-@]/.test(val.trim());
    };

    for (const [colName, colVal] of Object.entries(raw)) {
      const textVal = cellToText(colVal);
      if (hasFormula(textVal)) {
        errors.push(
          `Cột "${colName}" chứa ký tự công thức không hợp lệ (=, +, -, @)`,
        );
      }
    }

    const full_name = cellToText(raw['Họ và tên học sinh (*)'])
      .trim()
      .toUpperCase();
    if (!full_name) errors.push('Họ và tên không được để trống');

    const studentCode = cellToText(raw['Mã học sinh']).trim() || undefined;

    const genderRaw = cellToText(raw['Giới tính (*)']).trim();
    let gender: Gender | undefined;
    if (!genderRaw) {
      gender = Gender.MALE;
    } else if (genderRaw.toLowerCase() === 'x') {
      gender = Gender.FEMALE;
    } else {
      gender = parseGenderFromLabel(genderRaw);
      if (!gender) {
        errors.push('Giới tính phải là "x" (Nữ), để trống (Nam) hoặc Nam, Nữ');
      }
    }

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
    } else {
      parent_phone = normalizePhone(parent_phone) || '';
      if (!parent_phone) {
        errors.push('SĐT phụ huynh không đúng định dạng');
      }
    }

    let province_code: string | undefined;
    const provinceVal = cellToText(raw['Tỉnh/Thành phố']).trim();
    if (provinceVal) {
      const provByCode = provinceByCode.get(provinceVal);
      if (provByCode) {
        province_code = provByCode.code;
      } else {
        const lower = provinceVal.toLowerCase();
        const provByName = provinceByName.get(lower);
        if (provByName) {
          province_code = provByName.code;
        } else {
          const provByFullName = provinceByFullName.get(lower);
          if (provByFullName) {
            province_code = provByFullName.code;
          } else {
            const normProv = lower
              .replace(/^(tỉnh|thành phố|tp\.?)\s+/i, '')
              .trim();
            const provByNorm = provinceByName.get(normProv);
            if (provByNorm) {
              province_code = provByNorm.code;
            } else {
              errors.push(
                `Không tìm thấy hoặc không xác định chính xác Tỉnh/Thành phố "${provinceVal}"`,
              );
            }
          }
        }
      }
    }

    let ward_code: string | undefined;
    const wardVal = cellToText(raw['Phường/Xã']).trim();
    if (wardVal && province_code) {
      const wardByCodeMatch = wardByCode.get(wardVal);
      if (wardByCodeMatch && wardByCodeMatch.province_code === province_code) {
        ward_code = wardByCodeMatch.code;
      } else {
        const key = `${province_code}:${wardVal.toLowerCase()}`;
        const wardByNameMatch = wardByName.get(key);
        if (wardByNameMatch) {
          ward_code = wardByNameMatch.code;
        } else {
          const wardByFullNameMatch = wardByFullName.get(key);
          if (wardByFullNameMatch) {
            ward_code = wardByFullNameMatch.code;
          } else {
            const normWard = wardVal
              .toLowerCase()
              .replace(/^(phường|xã|thị trấn|tp\.?)\s+/i, '')
              .trim();
            if (normWard) {
              const normKey = `${province_code}:${normWard}`;
              const wardByNorm = wardByName.get(normKey);
              if (wardByNorm) {
                ward_code = wardByNorm.code;
              } else {
                errors.push(
                  `Không tìm thấy hoặc không xác định chính xác Phường/Xã "${wardVal}" thuộc Tỉnh/Thành phố đã chọn`,
                );
              }
            } else {
              errors.push(
                `Không tìm thấy hoặc không xác định chính xác Phường/Xã "${wardVal}" thuộc Tỉnh/Thành phố đã chọn`,
              );
            }
          }
        }
      }
    }

    const rawEthnicity = cellToText(raw['Dân tộc']).trim();
    const ethnicityParsed = parseEthnicityFromLabel(rawEthnicity);
    if (rawEthnicity && !ethnicityParsed) {
      errors.push(`Dân tộc không hợp lệ: "${rawEthnicity}"`);
    }

    if (errors.length > 0) {
      results.push({
        rowIndex,
        dto: null,
        studentCode,
        error: errors.join('; '),
      });
      continue;
    }

    const rawPhoneVal = cellToText(raw['SĐT học sinh']).trim();
    const phone = rawPhoneVal
      ? normalizePhone(rawPhoneVal) || undefined
      : undefined;

    const rawNationalIdVal = cellToText(raw['Số CCCD']).trim();
    const national_id = rawNationalIdVal
      ? normalizeNationalId(rawNationalIdVal) || undefined
      : undefined;

    const dto: CreateStudentDto = {
      full_name,
      gender: gender as Gender,
      date_of_birth,
      parent_name,
      parent_phone,
      ethnicity: ethnicityParsed,
      phone,
      national_id,
      province_code,
      ward_code,
      street: cellToText(raw['Địa chỉ chi tiết']).trim() || undefined,
    };

    const dtoInstance = plainToInstance(CreateStudentDto, dto);
    const validationErrors = await validate(dtoInstance);
    if (validationErrors.length > 0) {
      const messages = validationErrors
        .map((e) => Object.values(e.constraints || {}).join(', '))
        .join('; ');
      results.push({
        rowIndex,
        dto: null,
        studentCode,
        error: messages,
      });
      continue;
    }

    results.push({ rowIndex, dto, studentCode, error: null });
  }

  return {
    className,
    academicYearName,
    rows: results,
  };
}
