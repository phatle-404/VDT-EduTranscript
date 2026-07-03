import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AdminAssignmentRepository } from '../repositories/admin-assignment.repository';
import {
  GetTeachersBySubjectQueryDto,
  CreateSubjectAssignmentDto,
  UpdateSubjectAssignmentDto,
  GetTeachersBySubjectResponseDto,
  SubjectAssignmentDetailDto,
} from '../dtos/admin-assignment.dto';

@Injectable()
export class AdminAssignmentService {
  private readonly logger = new Logger(AdminAssignmentService.name);

  constructor(private readonly assignmentRepo: AdminAssignmentRepository) {}

  async getTeachersBySubject(
    adminId: number,
    query: GetTeachersBySubjectQueryDto,
  ): Promise<GetTeachersBySubjectResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] getTeachersBySubject | admin_id=${adminId} | subject_id=${query.subject_id} | grade=${query.grade_level}`,
    );

    const results = await this.assignmentRepo.findTeachersBySubject(
      query.subject_id,
      query.grade_level,
    );

    return {
      data: results.map((r) => ({
        teacher_id: r.teacher.id,
        teacher_code: r.teacher.teacher_code,
        full_name: r.teacher.full_name,
      })),
    };
  }

  async createAssignment(
    adminId: number,
    dto: CreateSubjectAssignmentDto,
  ): Promise<SubjectAssignmentDetailDto> {
    this.logger.log(
      `[ADMIN_AUDIT] assignSubject | admin_id=${adminId} | class_id=${dto.class_id} | subject_id=${dto.subject_id} | teacher_id=${dto.teacher_id}`,
    );

    const classRecord = await this.assignmentRepo.findClassById(dto.class_id);
    if (!classRecord) throw new NotFoundException('Không tìm thấy lớp học');

    const subject = await this.assignmentRepo.findSubjectById(dto.subject_id);
    if (!subject) throw new NotFoundException('Không tìm thấy môn học');

    const teacher = await this.assignmentRepo.findTeacherById(dto.teacher_id);
    if (!teacher) throw new NotFoundException('Không tìm thấy giáo viên');

    const teacherSubject = await this.assignmentRepo.findTeacherSubject(
      dto.teacher_id,
      dto.subject_id,
    );
    if (!teacherSubject) {
      throw new BadRequestException(
        'Giáo viên không được phân công dạy môn này',
      );
    }

    if (!teacherSubject.grade_levels.includes(classRecord.grade_level)) {
      throw new BadRequestException(
        'Giáo viên không được phân công dạy khối này',
      );
    }

    const assignment = await this.assignmentRepo.transaction(async (tx) => {
      const existing = await tx.subjectAssignment.findFirst({
        where: {
          class_id: dto.class_id,
          subject_id: dto.subject_id,
          semester_id: dto.semester_id,
        },
      });
      if (existing) {
        throw new ConflictException(
          'Phân công cho lớp, môn và học kỳ này đã tồn tại',
        );
      }

      return tx.subjectAssignment.create({
        data: {
          class_id: dto.class_id,
          subject_id: dto.subject_id,
          semester_id: dto.semester_id,
          teacher_id: dto.teacher_id,
          created_by_user_id: adminId,
        },
      });
    });

    this.logger.log(
      `[ADMIN_AUDIT] assignSubject success | admin_id=${adminId} | assignment_id=${assignment.id}`,
    );

    return {
      id: assignment.id,
      class_id: assignment.class_id,
      subject_id: assignment.subject_id,
      semester_id: assignment.semester_id,
      teacher_id: assignment.teacher_id,
      teacher_name: teacher.full_name,
      created_at: new Date(),
    };
  }

  async updateAssignment(
    adminId: number,
    assignmentId: number,
    dto: UpdateSubjectAssignmentDto,
  ): Promise<SubjectAssignmentDetailDto> {
    this.logger.log(
      `[ADMIN_AUDIT] updateAssignment | admin_id=${adminId} | assignment_id=${assignmentId}`,
    );

    const assignment =
      await this.assignmentRepo.findAssignmentById(assignmentId);
    if (!assignment) throw new NotFoundException('Không tìm thấy phân công');

    const gradebook = assignment.gradebooks?.[0];
    if (gradebook?.status === 'APPROVED') {
      throw new ConflictException(
        'Phân công đã được duyệt, không thể thay đổi giáo viên',
      );
    }

    if (gradebook?.status === 'PENDING') {
      this.logger.warn(
        `[ADMIN_AUDIT][ASSIGNMENT_CHANGED_WHILE_PENDING] updateAssignment | admin_id=${adminId} | assignment_id=${assignmentId} | old_teacher=${assignment.teacher_id} | new_teacher=${dto.teacher_id}`,
      );
    }

    const teacher = await this.assignmentRepo.findTeacherById(dto.teacher_id);
    if (!teacher) throw new NotFoundException('Không tìm thấy giáo viên');

    const teacherSubject = await this.assignmentRepo.findTeacherSubject(
      dto.teacher_id,
      assignment.subject_id,
    );
    if (!teacherSubject) {
      throw new BadRequestException(
        'Giáo viên mới không được phân công dạy môn này',
      );
    }

    if (
      dto.grade_levels &&
      (!Array.isArray(dto.grade_levels) || dto.grade_levels.length === 0)
    ) {
      throw new BadRequestException('grade_levels phải là mảng không rỗng');
    }

    const updated = await this.assignmentRepo.updateAssignment(assignmentId, {
      teacher_id: dto.teacher_id,
    });

    this.logger.log(
      `[ADMIN_AUDIT] updateAssignment success | admin_id=${adminId} | assignment_id=${assignmentId}`,
    );

    return {
      id: updated.id,
      class_id: updated.class_id,
      subject_id: updated.subject_id,
      semester_id: updated.semester_id,
      teacher_id: updated.teacher_id,
      teacher_name: teacher.full_name,
      created_at: new Date(),
    };
  }

  async deleteAssignment(
    adminId: number,
    assignmentId: number,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[ADMIN_AUDIT] deleteAssignment | admin_id=${adminId} | assignment_id=${assignmentId}`,
    );

    const assignment =
      await this.assignmentRepo.findAssignmentById(assignmentId);
    if (!assignment) throw new NotFoundException('Không tìm thấy phân công');

    const gradebook = assignment.gradebooks?.[0];

    const hasGrades = await this.assignmentRepo.hasStudentGrades(assignmentId);
    if (hasGrades) {
      throw new ConflictException('Phân công đã có điểm, không thể xóa');
    }

    if (gradebook?.status === 'APPROVED') {
      throw new ConflictException(
        'Bảng điểm đã được duyệt, không thể xóa phân công',
      );
    }

    if (gradebook?.status === 'PENDING') {
      throw new ConflictException(
        'Bảng điểm đang chờ duyệt, không thể xóa phân công',
      );
    }

    await this.assignmentRepo.deleteAssignment(assignmentId);

    this.logger.log(
      `[ADMIN_AUDIT] deleteAssignment success | admin_id=${adminId} | assignment_id=${assignmentId}`,
    );

    return { message: 'Đã xóa phân công' };
  }
}
