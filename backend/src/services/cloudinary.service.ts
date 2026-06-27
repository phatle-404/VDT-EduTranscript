import {
  Injectable,
  OnModuleInit,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class CloudinaryService implements OnModuleInit {
  private readonly logger = new Logger(CloudinaryService.name);

  constructor(private readonly configService: ConfigService) {}
  onModuleInit() {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });
    this.logger.log('[AUDIT] CloudinaryService initialized');
  }
  /**
   * Check file constraints (mime types, emptiness, file size).
   */
  checkFileConstraints(file: Express.Multer.File): void {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!file.mimetype || !allowedTypes.includes(file.mimetype)) {
      this.logger.warn(
        `[AUDIT] checkFileConstraints | invalid mime type: ${file.mimetype}`,
      );
      throw new BadRequestException(
        'Loại tệp không hợp lệ. Cho phép: jpg, png, webp, jpeg',
      );
    }
    if (!file.buffer || file.buffer.length === 0) {
      this.logger.warn('[AUDIT] checkFileConstraints | empty file buffer');
      throw new BadRequestException('Tệp ảnh trống hoặc không đọc được.');
    }
    const maxFileSize =
      this.configService.get<number>('MAX_FILE_SIZE') ?? 2 * 1024 * 1024;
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
   * Upload image file to Cloudinary.
   */
  async uploadFile(file: Express.Multer.File, folder = 'vdt'): Promise<string> {
    this.logger.log(`[AUDIT] uploadFile | folder=${folder}`);
    this.checkFileConstraints(file);
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
        },
        (error, result) => {
          if (error) {
            const msg =
              (error as { message?: string })?.message || 'Unknown error';
            this.logger.error(`[AUDIT] uploadFile failed | ${msg}`);
            return reject(new BadRequestException(`Upload thất bại: ${msg}`));
          }
          if (!result) {
            this.logger.error(`[AUDIT] uploadFile failed | no result returned`);
            return reject(
              new BadRequestException(
                'Upload thất bại: không có kết quả trả về',
              ),
            );
          }
          this.logger.log(
            `[AUDIT] uploadFile success | url=${result.secure_url}`,
          );
          resolve(result.secure_url);
        },
      );
      uploadStream.end(file.buffer);
    });
  }
  /**
   * Extract public ID from a Cloudinary URL.
   */
  private extractPublicId(url: string): string | null {
    const regex = /\/v\d+\/([^.]+)\.[a-zA-Z0-9]+$/;
    const match = url.match(regex);
    if (match) {
      return match[1];
    }
    const fallbackRegex = /\/upload\/([^.]+)\.[a-zA-Z0-9]+$/;
    const fallbackMatch = url.match(fallbackRegex);
    return fallbackMatch ? fallbackMatch[1] : null;
  }
  /**
   * Delete an image from Cloudinary using its secure URL.
   */
  async deleteFile(url: string): Promise<boolean> {
    const publicId = this.extractPublicId(url);
    if (!publicId) {
      this.logger.warn(
        `[AUDIT] deleteFile | unable to extract public ID from URL: ${url}`,
      );
      return false;
    }
    this.logger.log(`[AUDIT] deleteFile | publicId=${publicId}`);
    try {
      const result = (await cloudinary.uploader.destroy(publicId)) as {
        result?: string;
      };
      const isSuccess = result?.result === 'ok';
      if (isSuccess) {
        this.logger.log(`[AUDIT] deleteFile success | publicId=${publicId}`);
      } else {
        this.logger.warn(
          `[AUDIT] deleteFile | status=${result?.result} | publicId=${publicId}`,
        );
      }
      return isSuccess;
    } catch (error) {
      this.logger.error(
        `[AUDIT] deleteFile failed | publicId=${publicId}`,
        error instanceof Error ? error.stack : undefined,
      );
      return false;
    }
  }
  /**
   * Replace an existing image with a new one.
   */
  async editFile(
    file: Express.Multer.File,
    oldUrl?: string,
    folder = 'vdt',
  ): Promise<string> {
    this.logger.log('[AUDIT] editFile | replacing image');
    const newUrl = await this.uploadFile(file, folder);
    if (oldUrl) {
      await this.deleteFile(oldUrl);
    }
    return newUrl;
  }
}
