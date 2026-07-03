import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AdminYearSubjectRepository } from '../repositories/admin-year-subject.repository';
import {
  GetYearSubjectsQueryDto,
  ActivateYearSubjectDto,
  GetYearSubjectsResponseDto,
  ActivateYearSubjectResponseDto,
  YearSubjectStatusDto,
} from '../dtos/admin-year-subject.dto';

@Injectable()
export class AdminYearSubjectService {
  private readonly logger = new Logger(AdminYearSubjectService.name);

  constructor(private readonly yearSubjectRepo: AdminYearSubjectRepository) {}

  async getYearSubjects(
    adminId: number,
    query: GetYearSubjectsQueryDto,
  ): Promise<GetYearSubjectsResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] getYearSubjects | admin_id=${adminId} | year_id=${query.academic_year_id}`,
    );

    const academicYear = await this.yearSubjectRepo.findAcademicYearById(
      query.academic_year_id,
    );
    if (!academicYear) throw new NotFoundException('Không tìm thấy năm học');

    const allSubjects = await this.yearSubjectRepo.findAllSubjects();
    let activeYearSubjects =
      await this.yearSubjectRepo.findYearSubjectsByAcademicYear(
        query.academic_year_id,
      );

    // Auto-copy from previous academic year if none activated
    if (activeYearSubjects.length === 0) {
      const prevYear = await this.yearSubjectRepo.findPreviousAcademicYear(
        query.academic_year_id,
      );
      if (prevYear) {
        const prevSubjects =
          await this.yearSubjectRepo.findYearSubjectsByAcademicYearFull(
            prevYear.id,
          );
        for (const ps of prevSubjects) {
          await this.yearSubjectRepo.createYearSubject({
            academic_year_id: query.academic_year_id,
            subject_id: ps.subject_id,
          });
        }
        this.logger.log(
          `[ADMIN_AUDIT] auto-copy year-subjects | admin_id=${adminId} | from_year_id=${prevYear.id} | to_year_id=${query.academic_year_id} | count=${prevSubjects.length}`,
        );
        activeYearSubjects =
          await this.yearSubjectRepo.findYearSubjectsByAcademicYear(
            query.academic_year_id,
          );
      }
    }

    const activeSubjectIds = new Set(
      activeYearSubjects.map((ys) => ys.subject_id),
    );

    const yearSubjectIds = activeYearSubjects.map((ys) => ys.subject_id);
    const { assignmentCounts, gradeCounts } =
      await this.yearSubjectRepo.getDeactivationBlockers(
        query.academic_year_id,
        yearSubjectIds,
      );

    const subjects: YearSubjectStatusDto[] = allSubjects.map((s) => {
      const isActive = activeSubjectIds.has(s.id);
      const hasAssignments = (assignmentCounts.get(s.id) ?? 0) > 0;
      const hasGrades = (gradeCounts.get(s.id) ?? 0) > 0;

      let can_deactivate = true;
      let deactivate_block_reason: string | undefined;

      if (isActive && hasAssignments) {
        can_deactivate = false;
        deactivate_block_reason =
          'Môn học đã được phân công giáo viên';
      } else if (isActive && hasGrades) {
        can_deactivate = false;
        deactivate_block_reason = 'Môn học đã có dữ liệu điểm';
      }

      return {
        subject_id: s.id,
        subject_code: s.subject_code,
        name: s.name,
        evaluation_type: s.evaluation_type,
        subject_type: s.subject_type,
        frequent_score_count: s.frequent_score_count,
        grade_levels: s.grade_levels,
        is_active: isActive,
        school_year_subject_id: activeYearSubjects.find(
          (ys) => ys.subject_id === s.id,
        )?.id,
        can_deactivate,
        deactivate_block_reason,
      };
    });

    return {
      academic_year: { id: academicYear.id, name: academicYear.name },
      subjects,
    };
  }

  async activateYearSubject(
    adminId: number,
    dto: ActivateYearSubjectDto,
  ): Promise<ActivateYearSubjectResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] activateYearSubject | admin_id=${adminId} | year_id=${dto.academic_year_id} | subject_id=${dto.subject_id}`,
    );

    const academicYear = await this.yearSubjectRepo.findAcademicYearById(
      dto.academic_year_id,
    );
    if (!academicYear) throw new NotFoundException('Không tìm thấy năm học');

    const existing = await this.yearSubjectRepo.findYearSubjectByComposite(
      dto.academic_year_id,
      dto.subject_id,
    );
    if (existing) {
      throw new ConflictException('Môn học đã được kích hoạt cho năm học này');
    }

    const yearSubject = await this.yearSubjectRepo.createYearSubject({
      academic_year_id: dto.academic_year_id,
      subject_id: dto.subject_id,
    });

    this.logger.log(
      `[ADMIN_AUDIT] activateYearSubject success | admin_id=${adminId} | id=${yearSubject.id}`,
    );

    return {
      id: yearSubject.id,
      academic_year_id: yearSubject.academic_year_id,
      subject_id: yearSubject.subject_id,
    };
  }

  async deactivateYearSubject(
    adminId: number,
    yearSubjectId: number,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[ADMIN_AUDIT] deactivateYearSubject | admin_id=${adminId} | year_subject_id=${yearSubjectId}`,
    );

    const yearSubject =
      await this.yearSubjectRepo.findYearSubjectById(yearSubjectId);
    if (!yearSubject)
      throw new NotFoundException(
        'Không tìm thấy cấu hình môn học cho năm học',
      );

    const assignmentCount =
      await this.yearSubjectRepo.countSubjectAssignmentsByYearSubject(
        yearSubjectId,
        yearSubject.academic_year_id,
      );
    if (assignmentCount > 0) {
      throw new ConflictException(
        'Không thể hủy kích hoạt vì môn học đang có phân công giáo viên',
      );
    }

    const gradeCount =
      await this.yearSubjectRepo.countStudentGradesByYearSubject(
        yearSubjectId,
        yearSubject.academic_year_id,
      );
    if (gradeCount > 0) {
      throw new ConflictException(
        'Không thể hủy kích hoạt vì môn học đang có điểm',
      );
    }

    await this.yearSubjectRepo.deleteYearSubject(yearSubjectId);

    this.logger.log(
      `[ADMIN_AUDIT] deactivateYearSubject success | admin_id=${adminId} | year_subject_id=${yearSubjectId}`,
    );

    return { message: 'Đã hủy kích hoạt môn học cho năm học này' };
  }
}
