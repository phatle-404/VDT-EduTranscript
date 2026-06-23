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
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import {
  Gender,
  ClassStudentStatus,
  StudentStatus,
  Ethnicity,
} from '@prisma/client';
import { TeacherBookService } from '../services/teacher-book.service';
import {
  HomeroomClassResponseDto,
  GetStudentsQueryDto,
  GetStudentsResponseDto,
  CreateStudentDto,
  CreateStudentResponseDto,
  StudentDetailResponseDto,
  UpdateStudentDto,
} from '../dtos/teacher-book.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/utils/jwt.util';
import { UserRole } from '../common/enums/index.enum';

@ApiTags('teacher-book')
@Controller('teacher-book')
export class TeacherBookController {
  private readonly logger = new Logger(TeacherBookController.name);

  constructor(private readonly teacherBookService: TeacherBookService) {}

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('homeroom-class')
  @ApiOperation({ summary: 'Lấy thông tin lớp chủ nhiệm hiện tại của GVCN' })
  @ApiResponse({
    status: 200,
    type: HomeroomClassResponseDto,
    description: 'Lấy thông tin lớp chủ nhiệm hiện tại thành công',
  })
  @ApiResponse({
    status: 404,
    description: 'Không tìm thấy hồ sơ giáo viên hoặc chưa phân công lớp',
  })
  @ApiResponse({
    status: 409,
    description: 'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
  })
  async getHomeroomClass(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
  ): Promise<HomeroomClassResponseDto> {
    this.logger.log(
      `[AUDIT] User ${user.sub} (role: ${user.role}) đang yêu cầu lớp chủ nhiệm`,
    );

    const result = await this.teacherBookService.getHomeroomClass(user.sub);

    // Versioning: Set Last-Modified header using the effective_date of the homeroom assignment
    const lastModified = result.effective_date
      ? new Date(result.effective_date)
      : new Date();
    res.setHeader('Last-Modified', lastModified.toUTCString());

    // Caching: Set Cache-Control header (private cache, 5 minutes, revalidate)
    res.setHeader('Cache-Control', 'private, max-age=300, must-revalidate');

    this.logger.log(
      `[AUDIT] Trả về lớp chủ nhiệm class_id=${result.class_id} cho giáo viên teacher_id=${result.teacher_id} (Last-Modified: ${lastModified.toUTCString()})`,
    );

    return result;
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER)
  @Get('students')
  @ApiOperation({ summary: 'Lấy danh sách học sinh lớp chủ nhiệm hiện tại' })
  @ApiQuery({ name: 'page_no', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'page_size', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'student_code', required: false, type: String })
  @ApiQuery({ name: 'full_name', required: false, type: String })
  @ApiQuery({ name: 'ethnicity', required: false, enum: Ethnicity })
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
      `[AUDIT] User ${user.sub} (role: ${user.role}) đang yêu cầu danh sách học sinh lớp chủ nhiệm`,
    );
    return this.teacherBookService.getStudents(user.sub, query);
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
    this.logger.log(`[AUDIT] User ${user.sub} requested addStudent`);
    return this.teacherBookService.addStudent(user.sub, dto, idempotencyKey);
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
      `[AUDIT] User ${user.sub} đang yêu cầu chi tiết học sinh class_student_id=${classStudentId}`,
    );
    return this.teacherBookService.getStudentClassDetail(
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
      `[AUDIT] User ${user.sub} yêu cầu cập nhật học sinh class_student_id=${classStudentId}`,
    );
    return this.teacherBookService.updateStudentInfo(
      user.sub,
      classStudentId,
      dto,
    );
  }
}
