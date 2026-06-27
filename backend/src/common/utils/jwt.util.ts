import * as jwt from 'jsonwebtoken';
import { UserRole } from '../enums/index.enum';

export interface JwtPayload {
  sub: number;
  role: UserRole;
  iat?: number;
  exp?: number;
}

/**
 * Trả về thời điểm hết hạn của token (dạng Date).
 * Giải mã không verify signature để lấy exp claim.
 */
export function getTokenExpiry(token: string): Date {
  const decoded = jwt.decode(token) as JwtPayload | null;

  if (!decoded?.exp) {
    // Fallback: hết hạn sau 8h từ bây giờ
    const fallback = new Date();
    fallback.setHours(fallback.getHours() + 8);
    return fallback;
  }

  return new Date(decoded.exp * 1000);
}
