import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import {
  ALLOWED_EXCEL_MIME,
  XLSX_MAGIC,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
} from '../constants';

@Injectable()
export class ParseXlsxFilePipe implements PipeTransform<
  Express.Multer.File,
  Express.Multer.File
> {
  transform(file: Express.Multer.File): Express.Multer.File {
    if (!file) {
      throw new BadRequestException('Vui lòng đính kèm file Excel (.xlsx)');
    }

    if (file.mimetype !== ALLOWED_EXCEL_MIME) {
      throw new BadRequestException('Chỉ chấp nhận file định dạng .xlsx');
    }

    // Magic bytes check (PK\x03\x04)
    if (
      !file.buffer ||
      file.buffer.length < 4 ||
      !file.buffer.subarray(0, 4).equals(XLSX_MAGIC)
    ) {
      throw new BadRequestException(
        'Nội dung file không phải định dạng .xlsx hợp lệ',
      );
    }

    if (!file.size || file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(
        `File không hợp lệ hoặc kích thước vượt quá ${MAX_FILE_SIZE_MB}MB`,
      );
    }

    return file;
  }
}
