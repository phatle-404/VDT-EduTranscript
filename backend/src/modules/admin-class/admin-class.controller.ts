import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  Query,
  Logger,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AdminClassService } from './admin-class.service';
import {
  GetAdminClassesQueryDto,
  GetClassSubjectsQueryDto,
  GetAdminClassesResponseDto,
  GetClassSubjectsResponseDto,
  SaveClassSubjectsRequestDto,
  SaveClassSubjectsResponseDto,
  ApplyGradeRequestDto,
  ApplyGradeResponseDto,
} from './dto/admin-class.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/utils/jwt.util';
import { UserRole } from '../../common/enums/index.enum';

@ApiTags('admin/classes')
@ApiBearerAuth()
@Controller('admin')
export class AdminClassController {
  private readonly logger = new Logger(AdminClassController.name);

  constructor(private readonly classService: AdminClassService) {}

  @Roles(UserRole.ADMIN)
  @Get('classes')
  @ApiOperation({ summary: 'Danh sách lớp (filter theo năm, khối)' })
  @ApiResponse({ status: 200, type: GetAdminClassesResponseDto })
  async getClasses(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetAdminClassesQueryDto,
  ): Promise<GetAdminClassesResponseDto> {
    this.logger.log(`[ADMIN_AUDIT] getClasses | admin_id=${user.sub}`);
    return this.classService.getClasses(user.sub, query);
  }

  @Roles(UserRole.ADMIN)
  @Get('class-subjects')
  @ApiOperation({
    summary: 'Môn học + trạng thái phân công của lớp',
  })
  @ApiResponse({ status: 200, type: GetClassSubjectsResponseDto })
  async getClassSubjects(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetClassSubjectsQueryDto,
  ): Promise<GetClassSubjectsResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] getClassSubjects | admin_id=${user.sub} | class_id=${query.class_id}`,
    );
    return this.classService.getClassSubjects(user.sub, query);
  }

  @Roles(UserRole.ADMIN)
  @Put('classes/:classId/save-subjects')
  @ApiOperation({
    summary: 'Lưu toàn bộ trạng thái phân công môn học cho lớp',
  })
  @ApiResponse({ status: 200, type: SaveClassSubjectsResponseDto })
  async saveClassSubjects(
    @CurrentUser() user: JwtPayload,
    @Param('classId', ParseIntPipe) classId: number,
    @Body() dto: SaveClassSubjectsRequestDto,
  ): Promise<SaveClassSubjectsResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] saveClassSubjects | admin_id=${user.sub} | class_id=${classId}`,
    );
    return this.classService.saveClassSubjects(user.sub, classId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Post('classes/:classId/apply-grade')
  @ApiOperation({
    summary: 'Áp dụng cấu hình phân công cho toàn khối',
  })
  @ApiResponse({ status: 200, type: ApplyGradeResponseDto })
  async applyToGrade(
    @CurrentUser() user: JwtPayload,
    @Param('classId', ParseIntPipe) classId: number,
    @Body() dto: ApplyGradeRequestDto,
  ): Promise<ApplyGradeResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] applyToGrade | admin_id=${user.sub} | class_id=${classId}`,
    );
    return this.classService.applyToGrade(user.sub, classId, dto);
  }
}
