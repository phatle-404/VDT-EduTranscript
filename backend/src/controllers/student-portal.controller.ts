import {
  Controller,
  Get,
  Patch,
  Body,
  Query,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { StudentPortalService } from '../services/student-portal.service';
import {
  UpdateProfileDto,
  GetTranscriptsQueryDto,
  StudentProfileResponseDto,
  TranscriptResponseDto,
} from '../dtos/student-portal.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/utils/jwt.util';
import { UserRole } from '../common/enums/index.enum';

@ApiTags('student-portal')
@Controller('student-portal')
export class StudentPortalController {
  private readonly logger = new Logger(StudentPortalController.name);

  constructor(
    private readonly studentPortalService: StudentPortalService,
  ) {}

  @ApiBearerAuth()
  @Roles(UserRole.STUDENT)
  @Get('profile')
  @ApiOperation({ summary: 'Lấy thông tin cá nhân học sinh' })
  @ApiResponse({
    status: 200,
    type: StudentProfileResponseDto,
    description: 'Lấy thông tin cá nhân thành công',
  })
  @ApiResponse({ status: 401, description: 'Chưa xác thực' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy học sinh' })
  async getProfile(
    @CurrentUser() user: JwtPayload,
  ): Promise<StudentProfileResponseDto> {
    this.logger.log(
      `[AUDIT] getProfile | user_id=${user.sub} | role=${user.role}`,
    );
    return this.studentPortalService.getProfile(user.sub);
  }

  @ApiBearerAuth()
  @Roles(UserRole.STUDENT)
  @Patch('profile')
  @ApiOperation({ summary: 'Cập nhật thông tin cá nhân học sinh' })
  @ApiResponse({
    status: 200,
    description: 'Cập nhật thông tin thành công',
  })
  @ApiResponse({ status: 400, description: 'Dữ liệu đầu vào không hợp lệ' })
  @ApiResponse({ status: 401, description: 'Chưa xác thực' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy học sinh' })
  @ApiResponse({ status: 500, description: 'Lỗi hệ thống' })
  async updateProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateProfileDto,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[AUDIT] updateProfile | user_id=${user.sub} | role=${user.role}`,
    );
    return this.studentPortalService.updateProfile(user.sub, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.STUDENT)
  @Get('transcripts')
  @ApiOperation({ summary: 'Lấy bảng điểm học sinh' })
  @ApiQuery({
    name: 'schoolYearId',
    required: false,
    type: Number,
    description: 'ID niên khóa (mặc định: niên khóa hiện tại)',
  })
  @ApiResponse({
    status: 200,
    type: TranscriptResponseDto,
    description: 'Lấy bảng điểm thành công',
  })
  @ApiResponse({ status: 401, description: 'Chưa xác thực' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy học sinh hoặc lớp' })
  @ApiResponse({ status: 500, description: 'Lỗi hệ thống' })
  async getTranscripts(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetTranscriptsQueryDto,
  ): Promise<TranscriptResponseDto> {
    this.logger.log(
      `[AUDIT] getTranscripts | user_id=${user.sub} | role=${user.role} | schoolYearId=${query.schoolYearId ?? 'current'}`,
    );
    return this.studentPortalService.getTranscripts(
      user.sub,
      query.schoolYearId,
    );
  }
}
