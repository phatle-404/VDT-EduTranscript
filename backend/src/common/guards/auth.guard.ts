import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AuthService } from '../../services/auth.service';
import { IS_PUBLIC_KEY, ROLES_KEY } from '../constants';
import type { JwtPayload } from '../utils/jwt.util';
import { UserRole } from '../enums/index.enum';

interface RequestWithUser extends Request {
  user?: JwtPayload;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1. Bỏ qua nếu route được đánh dấu @Public()
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithUser>();

    // 2. Đọc token từ HttpOnly cookie
    const token = request.cookies?.['access_token'] as string | undefined;
    if (!token) {
      throw new UnauthorizedException('Vui lòng đăng nhập để tiếp tục');
    }

    // 3. Xác thực token (decode + blacklist check + is_active check)
    const payload = await this.authService.validateToken(token);
    request.user = payload;

    // 4. Kiểm tra @Roles() metadata
    const requiredRoles = this.reflector.getAllAndOverride<
      (UserRole | 'ANY')[]
    >(ROLES_KEY, [context.getHandler(), context.getClass()]);

    // Không có @Roles() → mặc định cần xác thực nhưng không giới hạn role
    if (!requiredRoles || requiredRoles.length === 0) return true;

    // 'ANY' → chỉ cần đã xác thực
    if (requiredRoles.includes('ANY')) return true;

    // Kiểm tra role của user có nằm trong danh sách yêu cầu không
    const hasRole = requiredRoles.includes(payload.role as UserRole);
    if (!hasRole) {
      throw new ForbiddenException(
        'Bạn không có quyền truy cập tài nguyên này',
      );
    }

    return true;
  }
}
