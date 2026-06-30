import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Headers,
  Res,
  Logger,
  Query,
  Param,
  ParseIntPipe,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { Gender, ClassStudentStatus, StudentStatus } from '@prisma/client';
import { StudentListService } from '../services/student-list.service';
import {
  GetStudentsQueryDto,
  GetStudentsResponseDto,
  CreateStudentDto,
  CreateStudentResponseDto,
  ImportStudentsResponseDto,
  StudentDetailResponseDto,
  UpdateStudentDto,
} from '../dtos';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/utils/jwt.util';
import { UserRole } from '../common/enums/index.enum';
import { ParseXlsxFilePipe } from '../common/pipes/parse-xlsx-file.pipe';

@ApiTags('teacher-book/students')
@Controller('teacher-book')
export class StudentListController {
  private readonly logger = new Logger(StudentListController.name);

  constructor(private readonly studentListService: StudentListService) {}

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('students')
  @ApiOperation({ summary: 'Lấy danh sách học sinh lớp chủ nhiệm hiện tại' })
  @ApiQuery({ name: 'page_no', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'page_size', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'gender', required: false, enum: Gender })
  @ApiQuery({
    name: 'class_student_status',
    required: false,
    enum: ClassStudentStatus,
  })
  @ApiQuery({ name: 'student_status', required: false, enum: StudentStatus })
  @ApiQuery({
    name: 'sort_by',
    required: false,
    enum: ['student_code', 'full_name'],
  })
  @ApiQuery({ name: 'sort_dir', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({
    status: 200,
    type: GetStudentsResponseDto,
    description: 'Trả danh sách học sinh kèm pagination meta',
  })
  @ApiResponse({
    status: 400,
    description: 'Query params không hợp lệ hoặc page_no vượt giới hạn',
  })
  @ApiResponse({
    status: 403,
    description: 'Tài khoản giáo viên bị vô hiệu hoá hoặc sai role',
  })
  @ApiResponse({
    status: 404,
    description: 'Không tìm thấy giáo viên hoặc chưa có lớp chủ nhiệm',
  })
  @ApiResponse({
    status: 409,
    description: 'Dữ liệu không nhất quán: nhiều lớp đang active',
  })
  @ApiResponse({ status: 500, description: 'Lỗi hệ thống' })
  async getStudents(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetStudentsQueryDto,
  ): Promise<GetStudentsResponseDto> {
    this.logger.log(
      `[AUDIT] getStudents | user_id=${user.sub} | role=${user.role}`,
    );
    return this.studentListService.getStudents(user.sub, query);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Post('students')
  @ApiOperation({ summary: 'Thêm mới học sinh vào lớp chủ nhiệm hiện tại' })
  @ApiResponse({
    status: 201,
    type: CreateStudentResponseDto,
    description: 'Thêm học sinh thành công',
  })
  @ApiResponse({
    status: 400,
    description: 'Dữ liệu đầu vào không hợp lệ',
  })
  @ApiResponse({
    status: 403,
    description: 'Không có quyền truy cập',
  })
  @ApiResponse({
    status: 409,
    description:
      'Lỗi xung đột (CCCD đã tồn tại, hoặc lỗi dữ liệu lớp chủ nhiệm)',
  })
  async addStudent(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateStudentDto,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ): Promise<CreateStudentResponseDto> {
    this.logger.log(
      `[AUDIT] addStudent | user_id=${user.sub} | role=${user.role}`,
    );
    return this.studentListService.addStudent(user.sub, dto, idempotencyKey);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('students/export-template')
  @ApiOperation({
    summary: 'Xuất file Excel mẫu để nhập liệu học sinh',
    description:
      'Tải về file .xlsx có header và dòng mẫu với đầy đủ tất cả các cột.',
  })
  @ApiResponse({ status: 200, description: 'File Excel mẫu' })
  @ApiResponse({ status: 403, description: 'Không có quyền' })
  async exportStudentTemplate(
    @CurrentUser() user: JwtPayload,
    @Res() res: Response,
  ): Promise<void> {
    this.logger.log(
      `[AUDIT] exportStudentTemplate | user_id=${user.sub} | role=${user.role}`,
    );
    const { buffer, filename } =
      await this.studentListService.exportStudentTemplate(user.sub);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Post('students/import')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Import danh sách học sinh từ file Excel (.xlsx)' })
  @ApiResponse({
    status: 201,
    type: ImportStudentsResponseDto,
    description: 'Import hoàn tất (partial success hợp lệ)',
  })
  @ApiResponse({
    status: 400,
    description: 'File không hợp lệ hoặc vượt giới hạn',
  })
  @ApiResponse({ status: 403, description: 'Không có quyền' })
  async importStudents(
    @CurrentUser() user: JwtPayload,
    @UploadedFile(ParseXlsxFilePipe) file: Express.Multer.File,
    @Body('importMode') importMode: 'CREATE' | 'UPDATE' = 'CREATE',
  ): Promise<ImportStudentsResponseDto> {
    this.logger.log(
      `[AUDIT] importStudents | user_id=${user.sub} | role=${user.role} | mode=${importMode}`,
    );
    return this.studentListService.importStudents(
      user.sub,
      file.buffer,
      importMode,
    );
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('students/:class_student_id')
  @ApiOperation({
    summary: 'Lấy chi tiết thông tin của một học sinh trong lớp chủ nhiệm',
  })
  @ApiParam({ name: 'class_student_id', type: Number })
  @ApiResponse({
    status: 200,
    type: StudentDetailResponseDto,
    description: 'Lấy thông tin chi tiết học sinh thành công',
  })
  @ApiResponse({
    status: 403,
    description: 'Không có quyền truy cập thông tin học sinh này',
  })
  async getStudentClassDetail(
    @CurrentUser() user: JwtPayload,
    @Param('class_student_id', ParseIntPipe) classStudentId: number,
  ): Promise<StudentDetailResponseDto> {
    this.logger.log(
      `[AUDIT] getStudentClassDetail | user_id=${user.sub} | role=${user.role} | class_student_id=${classStudentId}`,
    );
    return this.studentListService.getStudentClassDetail(
      user.sub,
      classStudentId,
    );
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Patch('students/:class_student_id')
  @ApiOperation({
    summary: 'Cập nhật thông tin học sinh trong lớp chủ nhiệm (GVCN)',
  })
  @ApiParam({ name: 'class_student_id', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Cập nhật thông tin học sinh thành công',
  })
  @ApiResponse({
    status: 400,
    description: 'Dữ liệu đầu vào không hợp lệ',
  })
  @ApiResponse({
    status: 403,
    description: 'Không có quyền chỉnh sửa học sinh này',
  })
  @ApiResponse({
    status: 409,
    description: 'Số CCCD đã tồn tại trên hệ thống',
  })
  async updateStudentInfo(
    @CurrentUser() user: JwtPayload,
    @Param('class_student_id', ParseIntPipe) classStudentId: number,
    @Body() dto: UpdateStudentDto,
  ): Promise<{ message: string; data: { class_student_id: number } }> {
    this.logger.log(
      `[AUDIT] updateStudentInfo | user_id=${user.sub} | role=${user.role} | class_student_id=${classStudentId}`,
    );
    return this.studentListService.updateStudentInfo(
      user.sub,
      classStudentId,
      dto,
    );
  }
}
