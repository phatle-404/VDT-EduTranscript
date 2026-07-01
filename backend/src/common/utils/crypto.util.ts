import * as crypto from 'crypto';
import { Logger } from '@nestjs/common';
import {
  CBC_ALGORITHM,
  GCM_ALGORITHM,
  PHONE_LENGTH,
  NATIONAL_ID_LENGTH,
} from '../constants';

const logger = new Logger('CryptoUtil');

function getRequiredEnvKey(key: string): string {
  const value = process.env[key];
  if (!value && process.env.NODE_ENV === 'production') {
    throw new Error(`Missing required env var: ${key}`);
  }
  if (!value) {
    logger.warn(
      `[CRYPTO] Missing env var "${key}" — using dev-fallback. NEVER deploy to production without this key.`,
    );
  }
  return value || 'dev-fallback-only';
}

const SECRET_KEY = crypto
  .createHash('sha256')
  .update(getRequiredEnvKey('CRYPTO_SECRET_KEY'))
  .digest();

const BLIND_INDEX_SECRET_KEY = getRequiredEnvKey('BLIND_INDEX_SECRET_KEY');

/**
 * Mã hóa chuỗi văn bản thuần (plaintext) bằng AES-256-GCM.
 * Trả về: iv_hex:ciphertext_hex:auth_tag_hex
 */
export function encrypt(text: string | null | undefined): string | null {
  if (!text) return null;
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(GCM_ALGORITHM, SECRET_KEY, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return `${iv.toString('hex')}:${encrypted}:${authTag}`;
  } catch (error) {
    logger.error(
      `[CRYPTO] encrypt failed | ${error instanceof Error ? error.message : 'unknown error'}`,
    );
    return null;
  }
}

/**
 * Giải mã chuỗi đã mã hóa.
 * Hỗ trợ tương thích ngược:
 * - AES-256-CBC: iv_hex:ciphertext_hex (2 parts)
 * - AES-256-GCM: iv_hex:ciphertext_hex:auth_tag_hex (3 parts)
 */
export function decrypt(
  encryptedText: string | null | undefined,
): string | null {
  if (!encryptedText) return null;

  const parts = encryptedText.split(':');

  if (parts.length < 2 || parts[0].length !== 32) {
    return encryptedText;
  }

  try {
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];

    if (parts.length === 3) {
      const authTag = Buffer.from(parts[2], 'hex');
      const decipher = crypto.createDecipheriv(GCM_ALGORITHM, SECRET_KEY, iv);
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    }

    if (parts.length === 2) {
      const decipher = crypto.createDecipheriv(CBC_ALGORITHM, SECRET_KEY, iv);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    }

    return encryptedText;
  } catch {
    return null;
  }
}

/**
 * Băm dữ liệu để tạo Blind Index (HMAC-SHA256).
 */
export function hashBlindIndex(text: string | null | undefined): string | null {
  if (!text) return null;
  return crypto
    .createHmac('sha256', BLIND_INDEX_SECRET_KEY)
    .update(text)
    .digest('hex');
}

/**
 * Chuẩn hóa số điện thoại: loại bỏ ký tự phi số, chuyển 84→0, thêm 0 nếu thiếu.
 * Trả về null nếu kết quả không đúng 10 chữ số.
 */
export function normalizePhone(
  phone: string | null | undefined,
): string | null {
  if (!phone) return null;
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('84')) {
    cleaned = '0' + cleaned.substring(2);
  }
  if (cleaned.length === 9) {
    cleaned = '0' + cleaned;
  }
  return cleaned.length === PHONE_LENGTH ? cleaned : null;
}

/**
 * Chuẩn hóa số CCCD: loại bỏ ký tự phi số, thêm 0 nếu thiếu.
 * Trả về null nếu kết quả không đúng 12 chữ số.
 */
export function normalizeNationalId(
  id: string | null | undefined,
): string | null {
  if (!id) return null;
  let cleaned = id.replace(/\D/g, '');
  if (cleaned.length === 11) {
    cleaned = '0' + cleaned;
  }
  return cleaned.length === NATIONAL_ID_LENGTH ? cleaned : null;
}
