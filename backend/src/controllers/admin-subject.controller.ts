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
import { AdminSubjectService } from '../services/admin-subject.service';
import {
  GetAdminSubjectsQueryDto,
  CreateSubjectDto,
  UpdateSubjectDto,
  GetAdminSubjectsResponseDto,
  AdminSubjectDto,
} from '../dtos/admin-subject.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/utils/jwt.util';
import { UserRole } from '../common/enums/index.enum';

@ApiTags('admin/subjects')
@ApiBearerAuth()
@Controller('admin')
export class AdminSubjectController {
  private readonly logger = new Logger(AdminSubjectController.name);

  constructor(private readonly subjectService: AdminSubjectService) {}

  @Roles(UserRole.ADMIN)
  @Get('subjects')
  @ApiOperation({ summary: 'Danh sách môn học (master list, phân trang)' })
  @ApiResponse({ status: 200, type: GetAdminSubjectsResponseDto })
  async getSubjects(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetAdminSubjectsQueryDto,
  ): Promise<GetAdminSubjectsResponseDto> {
    this.logger.log(`[ADMIN_AUDIT] getSubjects | admin_id=${user.sub}`);
    return this.subjectService.getSubjects(user.sub, query);
  }

  @Roles(UserRole.ADMIN)
  @Post('subjects')
  @ApiOperation({ summary: 'Thêm môn học mới vào danh mục' })
  @ApiResponse({ status: 201, type: AdminSubjectDto })
  async createSubject(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateSubjectDto,
  ): Promise<AdminSubjectDto> {
    this.logger.log(
      `[ADMIN_AUDIT] createSubject | admin_id=${user.sub} | code=${dto.subject_code}`,
    );
    return this.subjectService.createSubject(user.sub, dto);
  }

  @Roles(UserRole.ADMIN)
  @Put('subjects/:id')
  @ApiOperation({ summary: 'Cập nhật thông tin môn học' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: AdminSubjectDto })
  async updateSubject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSubjectDto,
  ): Promise<AdminSubjectDto> {
    this.logger.log(
      `[ADMIN_AUDIT] updateSubject | admin_id=${user.sub} | subject_id=${id}`,
    );
    return this.subjectService.updateSubject(user.sub, id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete('subjects/:id')
  @ApiOperation({ summary: 'Xóa môn học khỏi danh mục' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200 })
  async deleteSubject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[ADMIN_AUDIT] deleteSubject | admin_id=${user.sub} | subject_id=${id}`,
    );
    return this.subjectService.deleteSubject(user.sub, id);
  }
}
