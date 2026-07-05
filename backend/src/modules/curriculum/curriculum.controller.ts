import { Controller, Get, Logger } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { CurriculumService } from '../../services';
import { AcademicYearResponseDto, SemesterResponseDto } from '../../dtos';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/utils/jwt.util';
import { UserRole } from '../../common/enums/index.enum';

@ApiTags('curriculum')
@Controller('curriculum')
export class CurriculumController {
  private readonly logger = new Logger(CurriculumController.name);

  constructor(private readonly curriculumService: CurriculumService) {}

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @Get('academic-years')
  @ApiOperation({ summary: 'Lấy danh sách năm học' })
  @ApiResponse({
    status: 200,
    type: [AcademicYearResponseDto],
    description: 'Lấy danh sách năm học thành công',
  })
  async getAcademicYears(
    @CurrentUser() user: JwtPayload,
  ): Promise<AcademicYearResponseDto[]> {
    this.logger.log(
      `[AUDIT] getAcademicYears | user_id=${user.sub} | role=${user.role}`,
    );
    return this.curriculumService.getAcademicYears();
  }

  @ApiBearerAuth()
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @Get('semesters')
  @ApiOperation({ summary: 'Lấy danh sách học kỳ' })
  @ApiResponse({
    status: 200,
    type: [SemesterResponseDto],
    description: 'Lấy danh sách học kỳ thành công',
  })
  async getSemesters(
    @CurrentUser() user: JwtPayload,
  ): Promise<SemesterResponseDto[]> {
    this.logger.log(
      `[AUDIT] getSemesters | user_id=${user.sub} | role=${user.role}`,
    );
    return this.curriculumService.getSemesters();
  }
}
