import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { TeacherBookRepository } from '../repositories/teacher-book.repository';
import { HomeroomClassDto } from '../dtos/teacher-book.dto';

@Injectable()
export class TeacherBookService {
  private readonly logger = new Logger(TeacherBookService.name);

  constructor(private readonly teacherBookRepository: TeacherBookRepository) {}

  async getHomeroomClass(userId: number): Promise<HomeroomClassDto> {
    this.logger.log(
      `[AUDIT] Bắt đầu xử lý lấy lớp chủ nhiệm cho user_id: ${userId}`,
    );

    // 1. Resolve teacher profile from userId
    const teacher =
      await this.teacherBookRepository.findTeacherByUserId(userId);
    if (!teacher) {
      this.logger.warn(
        `[AUDIT] Không tìm thấy hồ sơ giáo viên cho user_id: ${userId}`,
      );
      throw new NotFoundException('Không tìm thấy hồ sơ giáo viên của bạn');
    }
    if (!teacher.user?.is_active) {
      this.logger.warn(
        `[AUDIT] Tài khoản giáo viên đã bị vô hiệu hóa cho user_id: ${userId}`,
      );
      throw new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá');
    }

    // 2. Fetch active assignments
    const assignments =
      await this.teacherBookRepository.findActiveHomeroomAssignments(
        teacher.id,
      );

    if (assignments.length === 0) {
      this.logger.warn(
        `[AUDIT] Giáo viên teacher_id=${teacher.id} chưa được giao lớp chủ nhiệm`,
      );
      throw new NotFoundException('Bạn chưa được giao lớp chủ nhiệm');
    }

    if (assignments.length > 1) {
      this.logger.error(
        `[AUDIT] [LỖI DỮ LIỆU] Giáo viên teacher_id=${teacher.id} có ${assignments.length} lớp chủ nhiệm hoạt động cùng lúc`,
      );
      throw new ConflictException(
        'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
      );
    }

    const assignment = assignments[0];
    this.logger.log(
      `[AUDIT] Giáo viên teacher_id=${teacher.id} có lớp chủ nhiệm class_id=${assignment.class.id}`,
    );

    return {
      homeroom_assignment_id: assignment.id,
      teacher_id: teacher.id,
      class_id: assignment.class.id,
      class_code: assignment.class.class_code,
      class_name: assignment.class.name,
      grade_level: assignment.class.grade_level,
      semester_id: assignment.semester.id,
      semester_name: assignment.semester.name,
      academic_year_id: assignment.semester.academic_year.id,
      academic_year_name: assignment.semester.academic_year.name,
      effective_date: assignment.effective_date,
      end_date: assignment.end_date,
    };
  }
}
