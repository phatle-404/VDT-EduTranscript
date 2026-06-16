import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../enums/index.enum';
import { ROLES_KEY } from '../constants';

/**
 * Decorator gán role yêu cầu cho endpoint.
 * Dùng 'ANY' để cho phép mọi user đã xác thực, bất kể role.
 *
 * @example
 * @Roles(UserRole.ADMIN)               // Chỉ Admin
 * @Roles(UserRole.TEACHER, UserRole.ADMIN) // Teacher hoặc Admin
 * @Roles('ANY')                        // Bất kỳ user đã đăng nhập
 */
export const Roles = (...roles: (UserRole | 'ANY')[]) =>
  SetMetadata(ROLES_KEY, roles);
