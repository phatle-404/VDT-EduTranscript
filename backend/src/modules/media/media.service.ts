import 'multer';
import {
  Injectable,
  OnModuleInit,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  configureCloudinary,
  uploadToCloudinary,
  deleteFromCloudinary,
  extractCloudinaryPublicId,
} from '../../common/utils/cloudinary.util';

@Injectable()
export class MediaService implements OnModuleInit {
  private readonly logger = new Logger(MediaService.name);

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    if (!cloudName || !apiKey || !apiSecret) {
      this.logger.error(
        '[AUDIT] Missing Cloudinary configurations. Upload features may fail.',
      );
      return;
    }

    configureCloudinary(cloudName, apiKey, apiSecret);
    this.logger.log('[AUDIT] MediaService initialized with Cloudinary config');
  }

  /**
   * Check file constraints (mime types, emptiness, file size, and magic bytes).
   */
  checkFileConstraints(file: Express.Multer.File): void {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/jpg',
      'application/pdf',
    ];

    if (!file.mimetype || !allowedTypes.includes(file.mimetype)) {
      this.logger.warn(
        `[AUDIT] checkFileConstraints | invalid mime type: ${file.mimetype}`,
      );
      throw new BadRequestException(
        'Loại tệp không hợp lệ. Cho phép: jpg, png, webp, jpeg, pdf',
      );
    }

    if (!file.buffer || file.buffer.length === 0) {
      this.logger.warn('[AUDIT] checkFileConstraints | empty file buffer');
      throw new BadRequestException('Tệp trống hoặc không đọc được.');
    }

    // Vulnerability Hardening: Inspect magic bytes to prevent MIME type spoofing
    const buffer = file.buffer;
    if (buffer.length < 4) {
      this.logger.warn('[AUDIT] checkFileConstraints | file buffer too small');
      throw new BadRequestException('Tệp quá nhỏ hoặc không hợp lệ.');
    }

    const isJpeg =
      buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    const isPdf =
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46; // %PDF
    const isWebp =
      buffer.slice(0, 4).toString('ascii') === 'RIFF' &&
      buffer.slice(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isPdf && !isWebp) {
      this.logger.warn(
        `[AUDIT] checkFileConstraints | magic bytes validation failed | mimetype=${file.mimetype}`,
      );
      throw new BadRequestException(
        'Nội dung tệp không khớp với định dạng cho phép (chỉ chấp nhận JPEG, PNG, WEBP, PDF)',
      );
    }

    const maxFileSize =
      this.configService.get<number>('MAX_FILE_SIZE') ?? 5 * 1024 * 1024; // Default 5MB
    if (file.buffer.length > maxFileSize) {
      const maxMb = (maxFileSize / (1024 * 1024)).toFixed(0);
      this.logger.warn(
        `[AUDIT] checkFileConstraints | file size ${file.buffer.length} exceeds max ${maxMb}MB`,
      );
      throw new BadRequestException(
        `Kích thước tệp vượt quá giới hạn (tối đa ${maxMb}MB)`,
      );
    }
  }

  /**
   * Upload image or PDF file to Cloudinary.
   */
  async uploadFile(file: Express.Multer.File, folder = 'vdt'): Promise<string> {
    this.logger.log(`[AUDIT] uploadFile starting | folder=${folder}`);
    this.checkFileConstraints(file);
    try {
      const url = await uploadToCloudinary(file.buffer, folder);
      this.logger.log(
        `[AUDIT] uploadFile success | url=${url} | folder=${folder}`,
      );
      return url;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `[AUDIT] uploadFile failed | folder=${folder} | error=${msg}`,
      );
      throw error;
    }
  }

  /**
   * Delete an image from Cloudinary using its secure URL.
   */
  async deleteFile(url: string): Promise<boolean> {
    const publicId = extractCloudinaryPublicId(url);
    if (!publicId) {
      this.logger.warn(
        `[AUDIT] deleteFile | unable to extract public ID from URL: ${url}`,
      );
      return false;
    }
    this.logger.log(`[AUDIT] deleteFile starting | publicId=${publicId}`);
    const isSuccess = await deleteFromCloudinary(publicId);
    if (isSuccess) {
      this.logger.log(`[AUDIT] deleteFile success | publicId=${publicId}`);
    } else {
      this.logger.warn(
        `[AUDIT] deleteFile failed or status not ok | publicId=${publicId}`,
      );
    }
    return isSuccess;
  }

  /**
   * Replace an existing image with a new one.
   */
  async editFile(
    file: Express.Multer.File,
    oldUrl?: string,
    folder = 'vdt',
  ): Promise<string> {
    this.logger.log('[AUDIT] editFile starting | replacing image');
    const newUrl = await this.uploadFile(file, folder);
    if (oldUrl) {
      await this.deleteFile(oldUrl);
    }
    return newUrl;
  }

  /**
   * Expose public ID extractor utility.
   */
  getPublicId(url: string): string | null {
    return extractCloudinaryPublicId(url);
  }
}
