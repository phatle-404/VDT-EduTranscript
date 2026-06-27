import * as ExcelJS from 'exceljs';
import {
  cellToText,
  cellToDate,
  buildExcelTemplate,
  parseExcelBuffer,
} from '../common/utils/excel.util';

describe('excel.util unit tests', () => {
  describe('cellToText', () => {
    it('should return empty string for null and undefined', () => {
      expect(cellToText(null)).toBe('');
      expect(cellToText(undefined)).toBe('');
    });

    it('should return string representation of primitive types', () => {
      expect(cellToText('Hello')).toBe('Hello');
      expect(cellToText(123)).toBe('123');
      expect(cellToText(true)).toBe('true');
    });

    it('should format Date objects to DD/MM/YYYY', () => {
      const date = new Date('2026-06-22');
      expect(cellToText(date)).toBe('22/06/2026');
    });

    it('should handle complex cell values like richText', () => {
      const complexValue = {
        richText: [{ text: 'Part 1 ' }, { text: 'Part 2' }],
      };
      expect(cellToText(complexValue as ExcelJS.CellValue)).toBe(
        'Part 1 Part 2',
      );
    });
  });

  describe('cellToDate', () => {
    it('should return null for null/undefined/empty string', () => {
      expect(cellToDate(null)).toBeNull();
      expect(cellToDate(undefined)).toBeNull();
      expect(cellToDate('')).toBeNull();
      expect(cellToDate('  ')).toBeNull();
    });

    it('should return same Date object if value is a Date', () => {
      const date = new Date('2026-06-22');
      const parsed = cellToDate(date);
      expect(parsed).toBeInstanceOf(Date);
      expect(parsed?.getTime()).toBe(date.getTime());
    });

    it('should parse DD/MM/YYYY strings', () => {
      const parsed = cellToDate('15/09/2008');
      expect(parsed).toBeInstanceOf(Date);
      expect(parsed?.getDate()).toBe(15);
      expect(parsed?.getMonth()).toBe(8); // September is 0-indexed month 8
      expect(parsed?.getFullYear()).toBe(2008);
    });

    it('should parse DD-MM-YYYY strings', () => {
      const parsed = cellToDate('15-09-2008');
      expect(parsed).toBeInstanceOf(Date);
      expect(parsed?.getDate()).toBe(15);
      expect(parsed?.getMonth()).toBe(8);
      expect(parsed?.getFullYear()).toBe(2008);
    });

    it('should parse Excel serial date numbers', () => {
      const serial = 39706; // Excel serial number for 15/09/2008
      const parsed = cellToDate(serial);
      expect(parsed).toBeInstanceOf(Date);
      expect(parsed?.getDate()).toBe(15);
      expect(parsed?.getMonth()).toBe(8);
      expect(parsed?.getFullYear()).toBe(2008);
    });

    it('should return null for invalid date strings', () => {
      expect(cellToDate('32/01/2024')).toBeNull(); // Day out of range
      expect(cellToDate('12/13/2024')).toBeNull(); // Month out of range
      expect(cellToDate('not-a-date')).toBeNull();
    });
  });

  describe('parseExcelBuffer integration tests', () => {
    /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument, @typescript-eslint/require-await */
    const mockPrisma = {
      province: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { code: '01', name: 'Hà Nội', full_name: 'Thành phố Hà Nội' },
          ]),
        findFirst: jest.fn().mockImplementation(async ({ where }) => {
          const normProv = (where.OR[0].name.equals || '').toLowerCase();
          if (normProv.includes('hà nội')) {
            return { code: '01', name: 'Hà Nội' };
          }
          return null;
        }),
      },
      ward: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            {
              code: '00001',
              name: 'Phường Dịch Vọng',
              full_name: 'Phường Dịch Vọng',
              province_code: '01',
            },
          ]),
        findFirst: jest.fn().mockImplementation(async ({ where }) => {
          const normWard = (where.OR[0].name.equals || '').toLowerCase();
          if (normWard.includes('dịch vọng')) {
            return { code: '00001', name: 'Phường Dịch Vọng' };
          }
          return null;
        }),
      },
    } as any;

    it('should skip the example row in buildExcelTemplate if left untouched', async () => {
      const buffer = await buildExcelTemplate();
      const parsed = await parseExcelBuffer(buffer, mockPrisma);
      // Example row (row 4) is skipped (data starts at row 5).
      // Empty data rows (5-9) have STT values so they are parsed but produce validation errors.
      expect(parsed.className).toBe('10A1');
      expect(parsed.academicYearName).toBe('2025-2026');
      expect(parsed.rows.length).toBe(5);
      expect(parsed.rows.every((r) => r.dto === null)).toBe(true);
    });

    it('should parse a row successfully if example values are modified', async () => {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Danh sách học sinh');

      // Title row
      sheet.addRow(['DANH SÁCH HỌC SINH LỚP 10A1 - NIÊN KHÓA 2025-2026']);

      // Header row (row 2 - helper)
      sheet.addRow([
        'Thầy cô xem hướng dẫn nhập trên tiêu đề mỗi cột. Các cột tiêu đề màu đỏ là bắt buộc nhập',
      ]);

      // Column Headers (row 3)
      sheet.addRow([
        'STT',
        'Mã học sinh',
        'Họ và tên học sinh (*)',
        'Giới tính (*)',
        'Ngày sinh',
        'Dân tộc',
        'SĐT học sinh',
        'Số CCCD',
        'Tỉnh/Thành phố',
        'Phường/Xã',
        'Địa chỉ chi tiết',
        'Tên phụ huynh (*)',
        'SĐT phụ huynh (*)',
      ]);

      // Example row (row 4)
      sheet.addRow([
        1,
        '251000001',
        'NGUYỄN VĂN A',
        'x',
        '15/09/2008',
        'Kinh',
        '0909123456',
        '079123456789',
        'Hà Nội',
        'Phường Dịch Vọng',
        'Số 1, đường ABC',
        'Nguyễn Văn B',
        '0901234567',
      ]);

      // Valid data row (row 5)
      sheet.addRow([
        2,
        '',
        'Trần Thị B',
        'x',
        '20/10/2008',
        'Kinh',
        '0909876543',
        '079987654321',
        'Hà Nội',
        'Phường Dịch Vọng',
        'Số 2, đường XYZ',
        'Trần Văn C',
        '0912345678',
      ]);

      const arrayBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(new Uint8Array(arrayBuffer));

      const parsed = await parseExcelBuffer(buffer, mockPrisma);
      expect(parsed.className).toBe('10A1');
      expect(parsed.academicYearName).toBe('2025-2026');
      expect(parsed.rows.length).toBe(1);
      expect(parsed.rows[0].error).toBeNull();
      expect(parsed.rows[0].dto).toBeDefined();
      expect(parsed.rows[0].dto?.full_name).toBe('TRẦN THỊ B');
      expect(parsed.rows[0].dto?.gender).toBe('FEMALE');
      expect(parsed.rows[0].dto?.date_of_birth).toBeInstanceOf(Date);
    });

    it('should auto-pad phone and CCCD numbers with leading zero and support case-insensitive ethnicity', async () => {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Danh sách học sinh');

      // Title row
      sheet.addRow(['DANH SÁCH HỌC SINH LỚP 10A1 - NIÊN KHÓA 2025-2026']);

      // Header row (row 2 - helper)
      sheet.addRow([
        'Thầy cô xem hướng dẫn nhập trên tiêu đề mỗi cột. Các cột tiêu đề màu đỏ là bắt buộc nhập',
      ]);

      // Column Headers (row 3)
      sheet.addRow([
        'STT',
        'Mã học sinh',
        'Họ và tên học sinh (*)',
        'Giới tính (*)',
        'Ngày sinh',
        'Dân tộc',
        'SĐT học sinh',
        'Số CCCD',
        'Tỉnh/Thành phố',
        'Phường/Xã',
        'Địa chỉ chi tiết',
        'Tên phụ huynh (*)',
        'SĐT phụ huynh (*)',
      ]);

      // Example row (row 4)
      sheet.addRow([
        1,
        '251000001',
        'NGUYỄN VĂN A',
        'x',
        '15/09/2008',
        'Kinh',
        '0909123456',
        '079123456789',
        'Hà Nội',
        'Phường Dịch Vọng',
        'Số 1, đường ABC',
        'Nguyễn Văn B',
        '0901234567',
      ]);

      // Data row (row 5) - Excel often stores phone/CCCD as numbers without leading zero
      sheet.addRow([
        2,
        '',
        'Trần Văn Pad',
        '',
        '',
        'kinh', // Dân tộc dạng lowercase
        909123456, // SĐT học sinh dạng số (thiếu số 0)
        79123456789, // CCCD dạng số (thiếu số 0)
        'Hà Nội',
        'Phường Dịch Vọng',
        'Số 2, đường XYZ',
        'Trần Văn C',
        901234567, // SĐT phụ huynh dạng số (thiếu số 0)
      ]);

      const arrayBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(new Uint8Array(arrayBuffer));

      const parsed = await parseExcelBuffer(buffer, mockPrisma);
      expect(parsed.rows.length).toBe(1);
      expect(parsed.rows[0].error).toBeNull();
      expect(parsed.rows[0].dto).toBeDefined();
      expect(parsed.rows[0].dto?.parent_phone).toBe('0901234567');
      expect(parsed.rows[0].dto?.phone).toBe('0909123456');
      expect(parsed.rows[0].dto?.national_id).toBe('079123456789');
      expect(parsed.rows[0].dto?.ethnicity).toBe('KINH'); // case-insensitive parsed
    });

    it('should return validation errors for invalid phone and CCCD formats', async () => {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Danh sách học sinh');

      // Title row
      sheet.addRow(['DANH SÁCH HỌC SINH LỚP 10A1 - NIÊN KHÓA 2025-2026']);

      // Header row (row 2 - helper)
      sheet.addRow([
        'Thầy cô xem hướng dẫn nhập trên tiêu đề mỗi cột. Các cột tiêu đề màu đỏ là bắt buộc nhập',
      ]);

      // Column Headers (row 3)
      sheet.addRow([
        'STT',
        'Mã học sinh',
        'Họ và tên học sinh (*)',
        'Giới tính (*)',
        'Ngày sinh',
        'Dân tộc',
        'SĐT học sinh',
        'Số CCCD',
        'Tỉnh/Thành phố',
        'Phường/Xã',
        'Địa chỉ chi tiết',
        'Tên phụ huynh (*)',
        'SĐT phụ huynh (*)',
      ]);

      // Example row (row 4)
      sheet.addRow([
        1,
        '251000001',
        'NGUYỄN VĂN A',
        'x',
        '15/09/2008',
        'Kinh',
        '0909123456',
        '079123456789',
        'Hà Nội',
        'Phường Dịch Vọng',
        'Số 1, đường ABC',
        'Nguyễn Văn B',
        '0901234567',
      ]);

      // Data row (row 5) - Invalid phone (too short) and invalid CCCD (too long)
      sheet.addRow([
        2,
        '',
        'Trần Thị Lỗi',
        'x',
        '',
        '',
        '',
        '123456789012345', // Invalid CCCD (too long)
        '',
        '',
        '',
        'Trần Văn C',
        '12345', // Invalid parent phone (too short)
      ]);

      const arrayBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(new Uint8Array(arrayBuffer));

      const parsed = await parseExcelBuffer(buffer, mockPrisma);
      expect(parsed.rows.length).toBe(1);
      expect(parsed.rows[0].dto).toBeNull();
      expect(parsed.rows[0].error).toContain(
        'SĐT phụ huynh không đúng định dạng',
      );
    });
    /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument, @typescript-eslint/require-await */
  });
});
