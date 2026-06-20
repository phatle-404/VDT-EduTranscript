import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  TeacherBookRepository,
  ClassStudentRow,
} from '../repositories/teacher-book.repository';
import {
  HomeroomClassResponseDto,
  GetStudentsQueryDto,
  StudentInClassResponseDto,
  GetStudentsResponseDto,
} from '../dtos/teacher-book.dto';
import { maskPhone } from '../common/utils/mask.util';

@Injectable()
export class TeacherBookService {
  private readonly logger = new Logger(TeacherBookService.name);

  constructor(private readonly teacherBookRepository: TeacherBookRepository) {}

  async getHomeroomClass(userId: number): Promise<HomeroomClassResponseDto> {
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

  /**
   * Fetch paginated list of students in the active homeroom class of the logged-in teacher.
   * Performs validation on teacher profile, active homeroom status, and paginated boundaries.
   */
  async getStudents(
    userId: number,
    query: GetStudentsQueryDto,
  ): Promise<GetStudentsResponseDto> {
    const start = Date.now();

    this.logger.log(
      `[AUDIT] getStudents | user_id=${userId} | query=${JSON.stringify(query)}`,
    );

    // 1. Resolve teacher profile from userId
    const teacher =
      await this.teacherBookRepository.findTeacherByUserId(userId);
    if (!teacher) {
      this.logger.warn(`[AUDIT] Teacher profile not found | user_id=${userId}`);
      throw new NotFoundException('Không tìm thấy hồ sơ giáo viên của bạn');
    }
    if (!teacher.user?.is_active) {
      this.logger.warn(`[AUDIT] Teacher account disabled | user_id=${userId}`);
      throw new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá');
    }

    // 2. Fetch active assignments
    const assignments =
      await this.teacherBookRepository.findActiveHomeroomAssignments(
        teacher.id,
      );

    if (assignments.length === 0) {
      this.logger.warn(
        `[AUDIT] No active homeroom assignment | teacher_id=${teacher.id}`,
      );
      throw new NotFoundException('Bạn chưa được giao lớp chủ nhiệm');
    }
    if (assignments.length > 1) {
      this.logger.error(
        `[AUDIT][DATA_INTEGRITY] Multiple active assignments | teacher_id=${teacher.id} | count=${assignments.length}`,
      );
      throw new ConflictException(
        'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
      );
    }

    const assignment = assignments[0];
    const classId = assignment.class.id;

    this.logger.log(
      `[AUDIT] Resolved class | teacher_id=${teacher.id} | class_id=${classId}`,
    );

    // 3. Query students
    let students: ClassStudentRow[];
    let total: number;
    let count_active: number;
    let count_transferred: number;
    let count_withdrawn: number;

    try {
      ({ students, total, count_active, count_transferred, count_withdrawn } =
        await this.teacherBookRepository.findStudentsByClassId(classId, query));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const stack = err instanceof Error ? err.stack : undefined;
      this.logger.error(
        `[AUDIT] DB error on findStudentsByClassId | class_id=${classId} | ${message}`,
        stack,
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi truy vấn danh sách học sinh',
      );
    }

    if (total === 0) {
      this.logger.warn(
        `[AUDIT] No students found in class_id=${classId} with applied filters`,
      );
    }

    // 4. Pagination meta
    const pageSize = query.page_size!;
    const pageNo = query.page_no!;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);

    if (pageNo > totalPages) {
      this.logger.warn(
        `[AUDIT] page_no out of range | page_no=${pageNo} | total_pages=${totalPages}`,
      );
      throw new BadRequestException(
        `page_no không hợp lệ, tổng số trang hiện tại là ${totalPages}`,
      );
    }

    // 5. Map to response
    const result: StudentInClassResponseDto[] = students.map((cs) => ({
      class_student_id: cs.id,
      student_id: cs.student.id,
      student_code: cs.student.student_code,
      full_name: cs.student.full_name,
      gender: cs.student.gender,
      ethnicity: cs.student.ethnicity,
      class_student_status: cs.status,
      parent_name: cs.student.parent_name,
      parent_phone: maskPhone(cs.student.parent_phone),
      image_url: cs.student.image_url,
      enrolled_date: cs.enrolled_date,
      end_date: cs.end_date,
    }));

    this.logger.log(
      `[AUDIT] getStudents complete | class_id=${classId} | total=${total} | returned=${
        result.length
      } | elapsed=${Date.now() - start}ms`,
    );

    return {
      class_id: classId,
      class_name: assignment.class.name,
      page_no: pageNo,
      page_size: pageSize,
      total,
      total_pages: totalPages,
      count_active,
      count_transferred,
      count_withdrawn,
      students: result,
    };
  }
}
