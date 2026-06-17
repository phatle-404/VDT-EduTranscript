import { Controller, Get } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UserService } from '../services/user.service';
import { UserResponseDto } from '../dtos/user.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/utils/jwt.util';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * Lấy thông tin người dùng hiện tại (Sidebar, Profile...).
   * Endpoint: GET /users/me
   */
  @ApiBearerAuth()
  @Roles('ANY') // Mọi user đã đăng nhập đều có thể truy cập
  @Get('me')
  @ApiOperation({ summary: 'Lấy thông tin tài khoản hiện tại' })
  @ApiResponse({
    status: 200,
    type: UserResponseDto,
    description: 'Lấy thông tin tài khoản hiện tại thành công',
  })
  async getCurrentUser(
    @CurrentUser() user: JwtPayload,
  ): Promise<UserResponseDto> {
    return this.userService.getCurrentUser(user.sub);
  }
}
