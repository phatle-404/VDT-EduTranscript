import {
  Controller,
  Get,
  Post,
  Body,
  Res,
  Logger,
  Query,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { SemesterName } from '@prisma/client';
import { StudentMonitoringService } from './student-monitoring.service';
import {
  GetMonitoringQueryDto,
  StudentMonitoringResponseDto,
  StudentTermDetailResponseDto,
  CreateDisputeDto,
  VerifyTermDto,
  RespondDisputeDto,
  ExportMonitoringQueryDto,
} from '../../dtos';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/utils/jwt.util';
import { UserRole } from '../../common/enums/index.enum';

@ApiTags('teacher-book/monitoring')
@Controller('teacher-book')
export class StudentMonitoringController {
  private readonly logger = new Logger(StudentMonitoringController.name);

  constructor(private readonly monitoringService: StudentMonitoringService) {}

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('monitoring')
  @ApiOperation({ summary: 'Lấy bảng theo dõi học tập của lớp chủ nhiệm' })
  @ApiResponse({
    status: 200,
    type: StudentMonitoringResponseDto,
    description: 'Lấy bảng theo dõi thành công',
  })
  async getMonitoringGrid(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetMonitoringQueryDto,
  ): Promise<StudentMonitoringResponseDto> {
    this.logger.log(
      `[AUDIT] getMonitoringGrid | user_id=${user.sub} | query=${JSON.stringify(query)}`,
    );
    return this.monitoringService.getMonitoringGrid(user.sub, query);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('monitoring/excel')
  @ApiOperation({ summary: 'Xuất file Excel bảng theo dõi học tập' })
  @ApiResponse({
    status: 200,
    description: 'Xuất Excel thành công',
  })
  async exportMonitoringExcel(
    @CurrentUser() user: JwtPayload,
    @Query() query: ExportMonitoringQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    this.logger.log(
      `[AUDIT] exportMonitoringExcel | user_id=${user.sub} | query=${JSON.stringify(query)}`,
    );
    const { buffer, filename } =
      await this.monitoringService.exportMonitoringExcel(user.sub, query);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );
    res.status(200).send(buffer);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('monitoring/student/:studentId/term/:term')
  @ApiOperation({ summary: 'Lấy chi tiết điểm số của học sinh theo học kỳ' })
  @ApiParam({ name: 'studentId', type: Number })
  @ApiParam({ name: 'term', enum: SemesterName })
  @ApiResponse({
    status: 200,
    type: StudentTermDetailResponseDto,
    description: 'Lấy chi tiết điểm thành công',
  })
  async getStudentTermDetail(
    @CurrentUser() user: JwtPayload,
    @Param('studentId', ParseIntPipe) studentId: number,
    @Param('term') term: SemesterName,
  ): Promise<StudentTermDetailResponseDto> {
    this.logger.log(
      `[AUDIT] getStudentTermDetail | user_id=${user.sub} | student_id=${studentId} | term=${term}`,
    );
    return this.monitoringService.getStudentTermDetail(
      user.sub,
      studentId,
      term,
    );
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Post('monitoring/dispute')
  @ApiOperation({ summary: 'Tạo yêu cầu khiếu nại điểm môn học' })
  @ApiResponse({
    status: 201,
    description: 'Gửi yêu cầu khiếu nại thành công',
  })
  async createDispute(
    @CurrentUser() user: JwtPayload,
    @Body() body: CreateDisputeDto,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(
      `[AUDIT] createDispute | user_id=${user.sub} | body=${JSON.stringify(body)}`,
    );
    return this.monitoringService.createDispute(user.sub, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Post('monitoring/dispute/:id/respond')
  @ApiOperation({
    summary: 'Phản hồi khiếu nại điểm môn học từ giáo viên bộ môn',
  })
  @ApiParam({ name: 'id', type: Number, description: 'ID của GradeDispute' })
  @ApiResponse({
    status: 200,
    description: 'Phản hồi khiếu nại thành công',
  })
  async respondToDispute(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) disputeId: number,
    @Body() body: RespondDisputeDto,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(
      `[AUDIT] respondToDispute | user_id=${user.sub} | dispute_id=${disputeId} | body=${JSON.stringify(body)}`,
    );
    return await this.monitoringService.respondToDispute(
      user.sub,
      disputeId,
      body,
    );
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Post('monitoring/verify')
  @ApiOperation({ summary: 'Xác nhận/Phê duyệt kết quả học kỳ của học sinh' })
  @ApiResponse({
    status: 201,
    description: 'Xác nhận phê duyệt thành công',
  })
  async verifyTerm(
    @CurrentUser() user: JwtPayload,
    @Body() body: VerifyTermDto,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(
      `[AUDIT] verifyTerm | user_id=${user.sub} | body=${JSON.stringify(body)}`,
    );
    return this.monitoringService.verifyTerm(user.sub, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('monitoring/subjects/:classId')
  @ApiOperation({
    summary: 'Lấy danh sách môn học của lớp cho tính năng theo dõi',
  })
  @ApiParam({ name: 'classId', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Lấy danh sách môn học thành công',
  })
  async getMonitoringSubjects(
    @CurrentUser() user: JwtPayload,
    @Param('classId', ParseIntPipe) classId: number,
  ): Promise<{ subject_code: string; subject_name: string }[]> {
    this.logger.log(
      `[AUDIT] getMonitoringSubjects | user_id=${user.sub} | class_id=${classId}`,
    );
    return this.monitoringService.getMonitoringSubjects(user.sub, classId);
  }
}
