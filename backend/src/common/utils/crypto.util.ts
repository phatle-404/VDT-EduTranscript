import * as crypto from 'crypto';

const CBC_ALGORITHM = 'aes-256-cbc';
const GCM_ALGORITHM = 'aes-256-gcm';

const SECRET_KEY = crypto
  .createHash('sha256')
  .update(
    process.env.CRYPTO_SECRET_KEY ||
      'default-crypto-fallback-key-32-chars-long',
  )
  .digest(); // Guaranteed to be exactly 32 bytes

const BLIND_INDEX_SECRET_KEY =
  process.env.BLIND_INDEX_SECRET_KEY || 'default-blind-index-fallback-key';

/**
 * Mã hóa chuỗi văn bản thuần (plaintext) bằng thuật toán AES-256-GCM.
 * Trả về chuỗi kết quả định dạng: iv_hex:ciphertext_hex:auth_tag_hex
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
    console.error('Encryption failed:', error);
    return null;
  }
}

/**
 * Giải mã chuỗi đã mã hóa.
 * Hỗ trợ tương thích ngược:
 * - Dữ liệu cũ (AES-256-CBC): định dạng iv_hex:ciphertext_hex
 * - Dữ liệu mới (AES-256-GCM): định dạng iv_hex:ciphertext_hex:auth_tag_hex
 */
export function decrypt(
  encryptedText: string | null | undefined,
): string | null {
  if (!encryptedText) return null;

  const parts = encryptedText.split(':');

  // Kiểm tra định dạng nhanh: iv dài 16 bytes = 32 ký tự hex.
  if (parts.length < 2 || parts[0].length !== 32) {
    return encryptedText; // Trả về dạng thô nếu không phải định dạng mã hóa
  }

  try {
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];

    if (parts.length === 3) {
      // AES-256-GCM
      const authTag = Buffer.from(parts[2], 'hex');
      const decipher = crypto.createDecipheriv(GCM_ALGORITHM, SECRET_KEY, iv);
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } else if (parts.length === 2) {
      // AES-256-CBC (Tương thích ngược)
      const decipher = crypto.createDecipheriv(CBC_ALGORITHM, SECRET_KEY, iv);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    }

    return encryptedText;
  } catch {
    // Nếu giải mã lỗi (ví dụ khóa sai, auth tag sai hoặc chuỗi ngẫu nhiên trùng định dạng)
    return encryptedText;
  }
}

/**
 * Băm dữ liệu để tạo Blind Index hỗ trợ tìm kiếm (HMAC-SHA256).
 */
export function hashBlindIndex(text: string | null | undefined): string | null {
  if (!text) return null;
  return crypto
    .createHmac('sha256', BLIND_INDEX_SECRET_KEY)
    .update(text)
    .digest('hex');
}

/**
 * Chuẩn hóa số điện thoại: loại bỏ ký tự phi số, chuyển đầu số 84 thành 0, tự động thêm 0 nếu thiếu.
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
  return cleaned;
}

/**
 * Chuẩn hóa số CCCD: loại bỏ ký tự phi số, tự động thêm 0 nếu thiếu.
 */
export function normalizeNationalId(
  id: string | null | undefined,
): string | null {
  if (!id) return null;
  let cleaned = id.replace(/\D/g, '');
  if (cleaned.length === 11) {
    cleaned = '0' + cleaned;
  }
  return cleaned;
}
