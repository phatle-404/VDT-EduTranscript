import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AdminSubjectRepository } from '../repositories/admin-subject.repository';
import {
  GetAdminSubjectsQueryDto,
  CreateSubjectDto,
  UpdateSubjectDto,
  GetAdminSubjectsResponseDto,
  AdminSubjectDto,
} from '../dtos/admin-subject.dto';

@Injectable()
export class AdminSubjectService {
  private readonly logger = new Logger(AdminSubjectService.name);

  constructor(private readonly subjectRepo: AdminSubjectRepository) {}

  async getSubjects(
    adminId: number,
    query: GetAdminSubjectsQueryDto,
  ): Promise<GetAdminSubjectsResponseDto> {
    this.logger.log(`[ADMIN_AUDIT] getSubjects | admin_id=${adminId}`);

    const { subjects, total } =
      await this.subjectRepo.findSubjectsWithFilter(query);
    const summary = await this.subjectRepo.countSummary();

    const pageNo = query.page_no ?? 1;
    const pageSize = query.page_size ?? 20;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);

    return {
      data: subjects,
      pagination: {
        page_no: pageNo,
        page_size: pageSize,
        total_pages: totalPages,
        total_items: total,
      },
      summary,
    };
  }

  async createSubject(
    adminId: number,
    dto: CreateSubjectDto,
  ): Promise<AdminSubjectDto> {
    this.logger.log(
      `[ADMIN_AUDIT] createSubject | admin_id=${adminId} | code=${dto.subject_code} | name=${dto.name}`,
    );

    const existing = await this.subjectRepo.findSubjectByCode(dto.subject_code);
    if (existing) {
      throw new ConflictException('Mã môn học đã tồn tại trên hệ thống');
    }

    const subject = await this.subjectRepo.createSubject({
      subject_code: dto.subject_code,
      name: dto.name,
      evaluation_type: dto.evaluation_type,
      subject_type: dto.subject_type,
      frequent_score_count: dto.frequent_score_count ?? 0,
      grade_levels: dto.grade_levels,
    });

    this.logger.log(
      `[ADMIN_AUDIT] createSubject success | admin_id=${adminId} | subject_id=${subject.id}`,
    );

    return subject;
  }

  async updateSubject(
    adminId: number,
    subjectId: number,
    dto: UpdateSubjectDto,
  ): Promise<AdminSubjectDto> {
    this.logger.log(
      `[ADMIN_AUDIT] updateSubject | admin_id=${adminId} | subject_id=${subjectId}`,
    );

    const subject = await this.subjectRepo.findSubjectById(subjectId);
    if (!subject) throw new NotFoundException('Không tìm thấy môn học');

    const updateData: Record<string, any> = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.subject_type !== undefined)
      updateData.subject_type = dto.subject_type;
    if (dto.frequent_score_count !== undefined) {
      updateData.frequent_score_count = dto.frequent_score_count;
    }
    if (dto.grade_levels !== undefined) {
      updateData.grade_levels = dto.grade_levels;
    }

    if (Object.keys(updateData).length === 0) {
      return subject;
    }

    const updated = await this.subjectRepo.updateSubject(subjectId, updateData);

    this.logger.log(
      `[ADMIN_AUDIT] updateSubject success | admin_id=${adminId} | subject_id=${subjectId}`,
    );

    return updated;
  }

  async deleteSubject(
    adminId: number,
    subjectId: number,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[ADMIN_AUDIT] deleteSubject | admin_id=${adminId} | subject_id=${subjectId}`,
    );

    const subject = await this.subjectRepo.findSubjectById(subjectId);
    if (!subject) throw new NotFoundException('Không tìm thấy môn học');

    const yearSubjectCount =
      await this.subjectRepo.countSchoolYearSubjectBySubject(subjectId);
    if (yearSubjectCount > 0) {
      throw new ConflictException(
        'Môn học đang được sử dụng trong năm học, không thể xóa',
      );
    }

    const assignmentCount =
      await this.subjectRepo.countSubjectAssignmentBySubject(subjectId);
    if (assignmentCount > 0) {
      throw new ConflictException(
        'Môn học đang có phân công giáo viên, không thể xóa',
      );
    }

    const teacherSubjectCount =
      await this.subjectRepo.countTeacherSubjectBySubject(subjectId);
    if (teacherSubjectCount > 0) {
      throw new ConflictException('Môn học đang được phân công cho giáo viên');
    }

    await this.subjectRepo.deleteSubject(subjectId);

    this.logger.log(
      `[ADMIN_AUDIT] deleteSubject success | admin_id=${adminId} | subject_id=${subjectId}`,
    );

    return { message: 'Đã xóa môn học khỏi danh mục' };
  }
}
