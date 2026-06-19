import { Controller, Get, Res, Logger } from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TeacherBookService } from '../services/teacher-book.service';
import { HomeroomClassDto } from '../dtos/teacher-book.dto';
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
    type: HomeroomClassDto,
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
  ): Promise<HomeroomClassDto> {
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
}
