export const MAX_FILE_SIZE_MB = 2;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
export const ALLOWED_EXCEL_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const XLSX_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
export const MAX_IMPORT_ROWS = 200;
