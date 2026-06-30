import { ConflictException, Injectable } from '@nestjs/common';
import { TeacherHelper } from '../common/helpers/teacher.helper';
import {
  TeacherBookSharedRepository,
  ActiveHomeroomAssignment,
} from '../repositories/teacher-book-shared.repository';

export interface TeacherContext {
  teacher: { id: number; full_name: string };
  assignment: ActiveHomeroomAssignment;
  classId: number;
  codePrefix: string;
}

@Injectable()
export class TeacherContextService {
  constructor(
    readonly teacherHelper: TeacherHelper,
    private readonly sharedRepository: TeacherBookSharedRepository,
  ) {}

  async resolve(userId: number): Promise<TeacherContext> {
    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    const assignments =
      await this.sharedRepository.findActiveHomeroomAssignments(teacher.id);
    if (assignments.length !== 1) {
      throw new ConflictException(
        'Giáo viên phải có chính xác 1 lớp chủ nhiệm đang hoạt động',
      );
    }
    const assignment = assignments[0];
    const classId = assignment.class.id;
    const academicYearStart = assignment.class.academic_year.name
      .split('-')[0]
      .slice(-2);
    const gradeMatch = assignment.class.grade_level.match(/\d+/);
    const gradeLevelNumber = gradeMatch ? gradeMatch[0].padStart(2, '0') : '00';

    const codePrefix = `${academicYearStart}${gradeLevelNumber}`;

    return {
      teacher,
      assignment,
      classId,
      codePrefix,
    };
  }
}
