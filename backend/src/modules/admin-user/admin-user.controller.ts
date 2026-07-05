import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  Logger,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { AdminUserService } from './admin-user.service';
import {
  GetAdminUsersQueryDto,
  CreateAdminUserDto,
  UpdateAdminUserDto,
  GetAdminUsersResponseDto,
  AdminUserDetailDto,
} from './dto/admin-user.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/utils/jwt.util';
import { UserRole } from '../../common/enums/index.enum';

@ApiTags('admin/accounts')
@ApiBearerAuth()
@Controller('admin')
export class AdminUserController {
  private readonly logger = new Logger(AdminUserController.name);

  constructor(private readonly userService: AdminUserService) {}

  @Roles(UserRole.ADMIN)
  @Get('users')
  @ApiOperation({ summary: 'Danh sách tài khoản (phân trang, filter, sort)' })
  @ApiResponse({ status: 200, type: GetAdminUsersResponseDto })
  async getUsers(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetAdminUsersQueryDto,
  ): Promise<GetAdminUsersResponseDto> {
    this.logger.log(`[ADMIN_AUDIT] getUsers | admin_id=${user.sub}`);
    return this.userService.getUsers(user.sub, query);
  }

  @Roles(UserRole.ADMIN)
  @Post('users')
  @ApiOperation({ summary: 'Tạo tài khoản mới' })
  @ApiResponse({ status: 201, type: AdminUserDetailDto })
  async createUser(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateAdminUserDto,
  ): Promise<AdminUserDetailDto> {
    this.logger.log(
      `[ADMIN_AUDIT] createUser | admin_id=${user.sub} | username=${dto.username}`,
    );
    return this.userService.createUser(user.sub, dto);
  }

  @Roles(UserRole.ADMIN)
  @Put('users/:id')
  @ApiOperation({ summary: 'Cập nhật thông tin tài khoản' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: AdminUserDetailDto })
  async updateUser(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAdminUserDto,
  ): Promise<AdminUserDetailDto> {
    this.logger.log(
      `[ADMIN_AUDIT] updateUser | admin_id=${user.sub} | target_user_id=${id}`,
    );
    return this.userService.updateUser(user.sub, id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete('users/:id')
  @ApiOperation({ summary: 'Vô hiệu hóa tài khoản (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200 })
  async deleteUser(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[ADMIN_AUDIT] deleteUser | admin_id=${user.sub} | target_user_id=${id}`,
    );
    return this.userService.deleteUser(user.sub, id);
  }
}
