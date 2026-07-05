import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Logger,
  ParseIntPipe,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  Res,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { GradebookService } from '../../services';
import {
  MyClassesQueryDto,
  MyClassesResponseDto,
  GetSubjectAssignmentsQueryDto,
  SubjectAssignmentsResponseDto,
  GetGradebookQueryDto,
  GradebookDataResponseDto,
  GradebookFileQueryDto,
  ImportGradebookResponseDto,
  SaveGradebookDto,
  PreviewImportResponseDto,
  UploadScoreProofDto,
  MediaResponseDto,
} from '../../dtos';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/utils/jwt.util';
import { UserRole } from '../../common/enums/index.enum';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';

@ApiTags('gradebook')
@Controller('gradebook')
export class GradebookController {
  private readonly logger = new Logger(GradebookController.name);

  constructor(private readonly gradebookService: GradebookService) {}

  // ---------------------------------------------------------------------------
  // GET static routes (must come before :assignmentId to avoid ParseIntPipe conflict)
  // ---------------------------------------------------------------------------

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
  @Get('export')
  @ApiOperation({
    summary: 'Xuất bảng điểm ra file Excel (Từng lớp hoặc tất cả các lớp)',
  })
  @ApiResponse({
    status: 200,
    description: 'Xuất file Excel thành công',
  })
  async exportGradebook(
    @CurrentUser() user: JwtPayload,
    @Query() query: GradebookFileQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    this.logger.log(
      `[AUDIT] exportGradebook | user_id=${user.sub} | role=${user.role} | subject_id=${query.subject_id}`,
    );
    const { buffer, filename } = await this.gradebookService.exportGradebook(
      user.sub,
      query,
    );
    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  // ---------------------------------------------------------------------------
  // GET dynamic route (after all GET static routes)
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // POST static routes (must come before :assignmentId to avoid ParseIntPipe conflict)
  // ---------------------------------------------------------------------------

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Post('import/preview')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Xem trước danh sách sheet lớp của file Excel' })
  @ApiResponse({
    status: 200,
    type: PreviewImportResponseDto,
    description: 'Xem trước file Excel thành công',
  })
  async previewImportExcel(
    @CurrentUser() user: JwtPayload,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<PreviewImportResponseDto> {
    this.logger.log(
      `[AUDIT] previewImportExcel | user_id=${user.sub} | role=${user.role} | file=${file?.originalname}`,
    );
    if (!file) {
      throw new BadRequestException('Vui lòng cung cấp file Excel hợp lệ');
    }
    return this.gradebookService.previewImportExcel(file.buffer);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Post('import')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Nhập điểm từ file Excel' })
  @ApiResponse({
    status: 200,
    type: ImportGradebookResponseDto,
    description: 'Nhập điểm từ Excel thành công',
  })
  async importGradebook(
    @CurrentUser() user: JwtPayload,
    @UploadedFile() file: Express.Multer.File,
    @Query() query: GradebookFileQueryDto,
  ): Promise<ImportGradebookResponseDto> {
    this.logger.log(
      `[AUDIT] importGradebook | user_id=${user.sub} | role=${user.role} | file=${file?.originalname}`,
    );
    if (!file) {
      throw new BadRequestException('Vui lòng cung cấp file Excel hợp lệ');
    }
    return this.gradebookService.importGradebook(user.sub, file.buffer, query);
  }

  // ---------------------------------------------------------------------------
  // POST dynamic routes (after all POST static routes)
  // ---------------------------------------------------------------------------

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Patch(':assignmentId')
  @ApiOperation({ summary: 'Lưu bảng điểm từ giao diện Web' })
  @ApiParam({
    name: 'assignmentId',
    type: Number,
    description: 'ID của SubjectAssignment',
  })
  @ApiResponse({
    status: 200,
    description: 'Lưu bảng điểm thành công',
  })
  async saveGradebook(
    @CurrentUser() user: JwtPayload,
    @Param('assignmentId', ParseIntPipe) assignmentId: number,
    @Body() body: SaveGradebookDto,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(
      `[AUDIT] saveGradebook | user_id=${user.sub} | role=${user.role} | assignment_id=${assignmentId}`,
    );
    return this.gradebookService.saveGradebookData(
      user.sub,
      assignmentId,
      body,
    );
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Patch(':assignmentId/submit')
  @ApiOperation({ summary: 'Nộp bảng điểm học kỳ (Khóa ghi)' })
  @ApiParam({
    name: 'assignmentId',
    type: Number,
    description: 'ID của SubjectAssignment',
  })
  @ApiResponse({
    status: 200,
    description: 'Nộp bảng điểm thành công',
  })
  async submitGradebook(
    @CurrentUser() user: JwtPayload,
    @Param('assignmentId', ParseIntPipe) assignmentId: number,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(
      `[AUDIT] submitGradebook | user_id=${user.sub} | role=${user.role} | assignment_id=${assignmentId}`,
    );
    return this.gradebookService.submitGradebook(user.sub, assignmentId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Post(':assignmentId/students/:studentId/proofs')
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Tải lên minh chứng bài thi (nhiều ảnh/PDF)' })
  @ApiResponse({
    status: 201,
    type: [MediaResponseDto],
    description: 'Tải lên minh chứng thành công',
  })
  async uploadScoreProofs(
    @CurrentUser() user: JwtPayload,
    @Param('assignmentId', ParseIntPipe) assignmentId: number,
    @Param('studentId', ParseIntPipe) studentId: number,
    @Body() body: UploadScoreProofDto,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<MediaResponseDto[]> {
    this.logger.log(
      `[AUDIT] uploadScoreProofs | user_id=${user.sub} | role=${user.role} | assignment_id=${assignmentId} | student_id=${studentId} | files_count=${files?.length}`,
    );
    if (!files || files.length === 0) {
      throw new BadRequestException(
        'Vui lòng cung cấp ít nhất một tệp tin minh chứng',
      );
    }
    return this.gradebookService.uploadScoreProofs(
      user.sub,
      assignmentId,
      studentId,
      body,
      files,
    );
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Delete(':assignmentId/students/:studentId/proofs/:mediaId')
  @ApiOperation({ summary: 'Xóa một ảnh/file minh chứng' })
  @ApiResponse({
    status: 200,
    description: 'Xóa minh chứng thành công',
  })
  async deleteScoreProof(
    @CurrentUser() user: JwtPayload,
    @Param('assignmentId', ParseIntPipe) assignmentId: number,
    @Param('studentId', ParseIntPipe) studentId: number,
    @Param('mediaId', ParseIntPipe) mediaId: number,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(
      `[AUDIT] deleteScoreProof | user_id=${user.sub} | role=${user.role} | assignment_id=${assignmentId} | student_id=${studentId} | media_id=${mediaId}`,
    );
    return this.gradebookService.deleteScoreProof(
      user.sub,
      assignmentId,
      studentId,
      mediaId,
    );
  }
}
