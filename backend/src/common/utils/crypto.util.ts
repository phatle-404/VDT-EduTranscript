import * as crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const SECRET_KEY = crypto
  .createHash('sha256')
  .update(
    process.env.CRYPTO_SECRET_KEY ||
      'default-crypto-fallback-key-32-chars-long',
  )
  .digest(); // Guaranteed to be exactly 32 bytes

/**
 * Mã hóa chuỗi văn bản thuần (plaintext) bằng thuật toán AES-256-CBC.
 * Trả về chuỗi kết quả định dạng: iv_hex:ciphertext_hex
 */
export function encrypt(text: string | null | undefined): string | null {
  if (!text) return null;
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, SECRET_KEY, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  } catch (error) {
    console.error('Encryption failed:', error);
    return null;
  }
}

/**
 * Giải mã chuỗi đã mã hóa bằng thuật toán AES-256-CBC.
 * Nếu chuỗi đầu vào không khớp định dạng mã hóa hoặc giải mã lỗi,
 * hàm sẽ tự động trả về chuỗi gốc ban đầu (hỗ trợ tương thích dữ liệu cũ).
 */
export function decrypt(
  encryptedText: string | null | undefined,
): string | null {
  if (!encryptedText) return null;

  // Kiểm tra định dạng nhanh: có dạng "iv_hex:ciphertext_hex" hay không
  // iv dài 16 bytes = 32 ký tự hex.
  const parts = encryptedText.split(':');
  if (parts.length !== 2 || parts[0].length !== 32) {
    return encryptedText; // Trả về dạng thô nếu không phải định dạng mã hóa
  }

  try {
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    const decipher = crypto.createDecipheriv(ALGORITHM, SECRET_KEY, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    // Nếu giải mã lỗi (ví dụ khóa sai hoặc chuỗi ngẫu nhiên trùng định dạng), trả về gốc ban đầu
    return encryptedText;
  }
}
