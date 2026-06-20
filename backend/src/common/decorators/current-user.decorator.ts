import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../utils/jwt.util';

/**
 * Decorator trích xuất thông tin user đã xác thực từ request.
 * Yêu cầu AuthGuard đã chạy trước và đặt request.user.
 *
 * @example
 * @Get('profile')
 * getProfile(@CurrentUser() user: JwtPayload) {
 *   return user;
 * }
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtPayload => {
    const request = ctx.switchToHttp().getRequest<{ user: JwtPayload }>();
    return request.user;
  },
);
