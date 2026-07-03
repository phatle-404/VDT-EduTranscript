import {
  Controller,
  Get,
  Post,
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
import { AdminYearSubjectService } from '../services/admin-year-subject.service';
import {
  GetYearSubjectsQueryDto,
  ActivateYearSubjectDto,
  GetYearSubjectsResponseDto,
  ActivateYearSubjectResponseDto,
} from '../dtos/admin-year-subject.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/utils/jwt.util';
import { UserRole } from '../common/enums/index.enum';

@ApiTags('admin/year-subjects')
@ApiBearerAuth()
@Controller('admin')
export class AdminYearSubjectController {
  private readonly logger = new Logger(AdminYearSubjectController.name);

  constructor(private readonly yearSubjectService: AdminYearSubjectService) {}

  @Roles(UserRole.ADMIN)
  @Get('year-subjects')
  @ApiOperation({
    summary: 'Môn học được kích hoạt trong năm học (kèm trạng thái)',
  })
  @ApiResponse({ status: 200, type: GetYearSubjectsResponseDto })
  async getYearSubjects(
    @CurrentUser() user: JwtPayload,
    @Query() query: GetYearSubjectsQueryDto,
  ): Promise<GetYearSubjectsResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] getYearSubjects | admin_id=${user.sub} | year_id=${query.academic_year_id}`,
    );
    return this.yearSubjectService.getYearSubjects(user.sub, query);
  }

  @Roles(UserRole.ADMIN)
  @Post('year-subjects')
  @ApiOperation({ summary: 'Kích hoạt môn học cho năm học' })
  @ApiResponse({ status: 201, type: ActivateYearSubjectResponseDto })
  async activateYearSubject(
    @CurrentUser() user: JwtPayload,
    @Body() dto: ActivateYearSubjectDto,
  ): Promise<ActivateYearSubjectResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] activateYearSubject | admin_id=${user.sub} | year_id=${dto.academic_year_id} | subject_id=${dto.subject_id}`,
    );
    return this.yearSubjectService.activateYearSubject(user.sub, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete('year-subjects/:id')
  @ApiOperation({ summary: 'Hủy kích hoạt môn học trong năm học' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200 })
  async deactivateYearSubject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[ADMIN_AUDIT] deactivateYearSubject | admin_id=${user.sub} | year_subject_id=${id}`,
    );
    return this.yearSubjectService.deactivateYearSubject(user.sub, id);
  }
}
