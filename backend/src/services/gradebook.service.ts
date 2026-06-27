import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { GradebookRepository } from '../repositories';
import { TeacherHelper } from '../common/helpers/teacher.helper';
import {
  MyClassesQueryDto,
  MyClassesResponseDto,
  GetSubjectAssignmentsQueryDto,
  SubjectAssignmentsResponseDto,
  GetGradebookQueryDto,
  GradebookDataResponseDto,
} from '../dtos';

@Injectable()
export class GradebookService {
  private readonly logger = new Logger(GradebookService.name);

  constructor(
    private readonly gradebookRepository: GradebookRepository,
    private readonly teacherHelper: TeacherHelper,
  ) {}

  async getMyClasses(
    userId: number,
    query: MyClassesQueryDto,
  ): Promise<MyClassesResponseDto> {
    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    const classes = await this.gradebookRepository.findActiveClassesByTeacher(
      teacher.id,
      query.academic_year,
      query.semester,
    );

    return {
      classes: classes.map((c) => ({
        id: c.class.id,
        name: c.class.name,
        grade_level: c.class.grade_level,
      })),
    };
  }

  async getSubjectAssignments(
    userId: number,
    query: GetSubjectAssignmentsQueryDto,
  ): Promise<SubjectAssignmentsResponseDto> {
    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    const assignments = await this.gradebookRepository.findSubjectAssignments(
      teacher.id,
      query.academic_year,
      query.semester,
      query.class_id,
    );

    return {
      assignments: assignments.map((a) => ({
        id: a.id,
        subject: a.subject,
        class: {
          id: a.class.id,
          name: a.class.name,
          grade_level: a.class.grade_level,
        },
        semester: { id: a.semester.id, name: a.semester.name },
        academic_year: {
          id: a.semester.academic_year.id,
          name: a.semester.academic_year.name,
        },
      })),
    };
  }

  private async syncStudentGrades(gradebookId: number, classId: number) {
    const activeStudentIds =
      await this.gradebookRepository.findActiveStudentIdsByClassId(classId);
    const existingGradeIds =
      await this.gradebookRepository.findStudentGradeIdsByGradebookId(
        gradebookId,
      );

    const missing = activeStudentIds.filter(
      (id) => !existingGradeIds.includes(id),
    );
    if (missing.length > 0) {
      await this.gradebookRepository.createEmptyStudentGrades(
        gradebookId,
        missing,
      );
    }

    return activeStudentIds.length;
  }

  async getGradebookData(
    userId: number,
    assignmentId: number,
    query: GetGradebookQueryDto,
  ): Promise<GradebookDataResponseDto> {
    const assignment =
      await this.gradebookRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw new NotFoundException('Phân công không tồn tại');
    }

    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    if (assignment.teacher_id !== teacher.id) {
      this.logger.warn(
        `[AUDIT] Unauthorized gradebook access attempt | user_id=${userId} | assignment_id=${assignmentId} | owner_teacher_id=${assignment.teacher_id}`,
      );
      throw new ForbiddenException('Bạn không có quyền xem bảng điểm này');
    }

    const gradebook =
      await this.gradebookRepository.upsertGradebook(assignmentId);

    const total = await this.syncStudentGrades(
      gradebook.id,
      assignment.class_id,
    );

    const pageNo = query.page_no ?? 1;
    const pageSize = query.page_size ?? 20;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);

    if (pageNo > totalPages && total > 0) {
      throw new BadRequestException(
        `page_no không hợp lệ, tổng số trang hiện tại là ${totalPages}`,
      );
    }

    const students = await this.gradebookRepository.findStudentsWithGrades(
      assignment.class_id,
      gradebook.id,
      assignment.subject.frequent_score_count,
      pageNo,
      pageSize,
    );

    return {
      assignment_id: assignmentId,
      subject: assignment.subject,
      class_name: assignment.class.name,
      semester_name: assignment.semester.name,
      academic_year_name: assignment.semester.academic_year.name,
      status: gradebook.status,
      page_no: pageNo,
      page_size: pageSize,
      total,
      total_pages: totalPages,
      students,
    };
  }
}
