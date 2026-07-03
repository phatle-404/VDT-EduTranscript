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
import { AdminAssignmentService } from '../services/admin-assignment.service';
import {
  GetTeachersBySubjectQueryDto,
  CreateSubjectAssignmentDto,
  UpdateSubjectAssignmentDto,
  GetTeachersBySubjectResponseDto,
  SubjectAssignmentDetailDto,
} from '../dtos/admin-assignment.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/utils/jwt.util';
import { UserRole } from '../common/enums/index.enum';

@ApiTags('admin/assignments')
@ApiBearerAuth()
@Controller('admin')
export class AdminAssignmentController {
  private readonly logger = new Logger(AdminAssignmentController.name);

  constructor(private readonly assignmentService: AdminAssignmentService) {}

  @Roles(UserRole.ADMIN)
  @Get('teachers/by-subject')
  @ApiOperation({ summary: 'Giáo viên có thể dạy môn + khối' })
  @ApiResponse({ status: 200, type: GetTeachersBySubjectResponseDto })
  async getTeachersBySubject(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetTeachersBySubjectQueryDto,
  ): Promise<GetTeachersBySubjectResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] getTeachersBySubject | admin_id=${user.sub} | subject_id=${query.subject_id}`,
    );
    return this.assignmentService.getTeachersBySubject(user.sub, query);
  }

  @Roles(UserRole.ADMIN)
  @Post('subject-assignments')
  @ApiOperation({ summary: 'Tạo phân công giáo viên' })
  @ApiResponse({ status: 201, type: SubjectAssignmentDetailDto })
  async createAssignment(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateSubjectAssignmentDto,
  ): Promise<SubjectAssignmentDetailDto> {
    this.logger.log(
      `[ADMIN_AUDIT] assignSubject | admin_id=${user.sub} | class_id=${dto.class_id} | subject_id=${dto.subject_id}`,
    );
    return this.assignmentService.createAssignment(user.sub, dto);
  }

  @Roles(UserRole.ADMIN)
  @Put('subject-assignments/:id')
  @ApiOperation({ summary: 'Đổi giáo viên phân công' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: SubjectAssignmentDetailDto })
  async updateAssignment(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSubjectAssignmentDto,
  ): Promise<SubjectAssignmentDetailDto> {
    this.logger.log(
      `[ADMIN_AUDIT] updateAssignment | admin_id=${user.sub} | assignment_id=${id}`,
    );
    return this.assignmentService.updateAssignment(user.sub, id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete('subject-assignments/:id')
  @ApiOperation({ summary: 'Xóa phân công' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200 })
  async deleteAssignment(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[ADMIN_AUDIT] deleteAssignment | admin_id=${user.sub} | assignment_id=${id}`,
    );
    return this.assignmentService.deleteAssignment(user.sub, id);
  }
}
