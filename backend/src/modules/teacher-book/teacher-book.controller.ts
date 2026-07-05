import { Controller, Get, Res, Logger } from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { StudentListService } from '../student-list/student-list.service';
import { HomeroomClassResponseDto } from '../../dtos';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/utils/jwt.util';
import { UserRole } from '../../common/enums/index.enum';

@ApiTags('teacher-book')
@Controller('teacher-book')
export class TeacherBookController {
  private readonly logger = new Logger(TeacherBookController.name);

  constructor(private readonly studentListService: StudentListService) {}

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
      `[AUDIT] getHomeroomClass | user_id=${user.sub} | role=${user.role}`,
    );

    const result = await this.studentListService.getHomeroomClass(user.sub);

    const lastModified = result.effective_date
      ? new Date(result.effective_date)
      : new Date();
    res.setHeader('Last-Modified', lastModified.toUTCString());
    res.setHeader('Cache-Control', 'private, max-age=300, must-revalidate');

    this.logger.log(
      `[AUDIT] getHomeroomClass done | teacher_id=${result.teacher_id} | class_id=${result.class_id}`,
    );

    return result;
  }
}
