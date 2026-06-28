import { v2 as cloudinary } from 'cloudinary';
import { BadRequestException } from '@nestjs/common';

/**
 * Configure Cloudinary SDK.
 */
export function configureCloudinary(
  cloudName: string,
  apiKey: string,
  apiSecret: string,
): void {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
}

/**
 * Upload a file buffer to Cloudinary and return the secure URL.
 */
export async function uploadToCloudinary(
  fileBuffer: Buffer,
  folder: string,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'auto',
      },
      (error, result) => {
        if (error) {
          const msg = error.message || 'Unknown error';
          return reject(new BadRequestException(`Upload thất bại: ${msg}`));
        }
        if (!result) {
          return reject(
            new BadRequestException('Upload thất bại: không có kết quả trả về'),
          );
        }
        resolve(result.secure_url);
      },
    );
    uploadStream.end(fileBuffer);
  });
}

/**
 * Delete a file from Cloudinary by secure URL or public ID.
 */
export async function deleteFromCloudinary(publicId: string): Promise<boolean> {
  try {
    const result = (await cloudinary.uploader.destroy(publicId)) as {
      result?: string;
    };
    return result?.result === 'ok';
  } catch {
    return false;
  }
}

/**
 * Extract public ID from a Cloudinary secure URL.
 */
export function extractCloudinaryPublicId(url: string): string | null {
  if (!url) return null;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return url;
  }
  const regex = /\/v\d+\/([^.]+)\.[a-zA-Z0-9]+$/;
  const match = url.match(regex);
  if (match) {
    return match[1];
  }
  const fallbackRegex = /\/upload\/([^.]+)\.[a-zA-Z0-9]+$/;
  const fallbackMatch = url.match(fallbackRegex);
  return fallbackMatch ? fallbackMatch[1] : null;
}
