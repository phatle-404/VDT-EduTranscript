import {
  Controller,
  Get,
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
  ApiParam,
} from '@nestjs/swagger';
import { GradebookService } from '../services';
import {
  MyClassesQueryDto,
  MyClassesResponseDto,
  GetSubjectAssignmentsQueryDto,
  SubjectAssignmentsResponseDto,
  GetGradebookQueryDto,
  GradebookDataResponseDto,
} from '../dtos';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/utils/jwt.util';
import { UserRole } from '../common/enums/index.enum';

@ApiTags('gradebook')
@Controller('gradebook')
export class GradebookController {
  private readonly logger = new Logger(GradebookController.name);

  constructor(private readonly gradebookService: GradebookService) {}

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('my-classes')
  @ApiOperation({ summary: 'Lấy danh sách lớp GV bộ môn đang dạy' })
  @ApiResponse({
    status: 200,
    type: MyClassesResponseDto,
    description: 'Lấy danh sách lớp thành công',
  })
  async getMyClasses(
    @CurrentUser() user: JwtPayload,
    @Query() query: MyClassesQueryDto,
  ): Promise<MyClassesResponseDto> {
    this.logger.log(
      `[AUDIT] getMyClasses | user_id=${user.sub} | role=${user.role} | academic_year=${query.academic_year} | semester=${query.semester ?? 'ALL'}`,
    );
    return this.gradebookService.getMyClasses(user.sub, query);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('subject-assignments')
  @ApiOperation({ summary: 'Lấy danh sách phân công môn học' })
  @ApiResponse({
    status: 200,
    type: SubjectAssignmentsResponseDto,
    description: 'Lấy phân công thành công',
  })
  async getSubjectAssignments(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetSubjectAssignmentsQueryDto,
  ): Promise<SubjectAssignmentsResponseDto> {
    this.logger.log(
      `[AUDIT] getSubjectAssignments | user_id=${user.sub} | role=${user.role} | academic_year=${query.academic_year} | semester=${query.semester ?? 'ALL'} | class_id=${query.class_id ?? 'ALL'}`,
    );
    return this.gradebookService.getSubjectAssignments(user.sub, query);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get(':assignmentId')
  @ApiOperation({ summary: 'Lấy bảng điểm chi tiết theo assignment' })
  @ApiParam({
    name: 'assignmentId',
    type: Number,
    description: 'ID của SubjectAssignment',
  })
  @ApiResponse({
    status: 200,
    type: GradebookDataResponseDto,
    description: 'Lấy bảng điểm thành công',
  })
  @ApiResponse({ status: 404, description: 'Phân công không tồn tại' })
  @ApiResponse({ status: 403, description: 'Không có quyền xem bảng điểm này' })
  async getGradebookData(
    @CurrentUser() user: JwtPayload,
    @Param('assignmentId', ParseIntPipe) assignmentId: number,
    @Query() query: GetGradebookQueryDto,
  ): Promise<GradebookDataResponseDto> {
    this.logger.log(
      `[AUDIT] getGradebookData | user_id=${user.sub} | role=${user.role} | assignment_id=${assignmentId}`,
    );
    return this.gradebookService.getGradebookData(
      user.sub,
      assignmentId,
      query,
    );
  }
}
