import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { AdminClassRepository } from './admin-class.repository';
import {
  GetAdminClassesQueryDto,
  GetClassSubjectsQueryDto,
  GetAdminClassesResponseDto,
  GetClassSubjectsResponseDto,
  ClassSubjectRowDto,
  SaveClassSubjectsRequestDto,
  SaveClassSubjectsResponseDto,
  ApplyGradeRequestDto,
  ApplyGradeResponseDto,
} from './dto/admin-class.dto';

@Injectable()
export class AdminClassService {
  private readonly logger = new Logger(AdminClassService.name);

  constructor(private readonly classRepo: AdminClassRepository) {}

  async getClasses(
    adminId: number,
    query: GetAdminClassesQueryDto,
  ): Promise<GetAdminClassesResponseDto> {
    this.logger.log(`[ADMIN_AUDIT] getClasses | admin_id=${adminId}`);

    const { classes, total } =
      await this.classRepo.findClassesWithFilter(query);
    const summary = await this.classRepo.countSummaryByGradeLevel(
      query.academic_year_id,
    );

    const pageNo = query.page_no ?? 1;
    const pageSize = query.page_size ?? 30;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);

    return {
      data: classes.map((c) => ({
        id: c.id,
        class_code: c.class_code,
        name: c.name,
        grade_level: c.grade_level,
        academic_year_id: c.academic_year_id,
        academic_year_name: c.academic_year.name,
        student_count: c.class_students.length,
      })),
      pagination: {
        page_no: pageNo,
        page_size: pageSize,
        total_pages: totalPages,
        total_items: total,
      },
      summary,
    };
  }

  async getClassSubjects(
    adminId: number,
    query: GetClassSubjectsQueryDto,
  ): Promise<GetClassSubjectsResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] getClassSubjects | admin_id=${adminId} | class_id=${query.class_id}`,
    );

    const classRecord = await this.classRepo.findClassById(query.class_id);
    if (!classRecord) throw new NotFoundException('Không tìm thấy lớp học');

    const yearSubjects = await this.classRepo.findSubjectsForClass(
      classRecord.academic_year_id,
    );
    const semesters = await this.classRepo.findSemestersByAcademicYear(
      classRecord.academic_year_id,
    );
    const assignments = await this.classRepo.findAssignmentsForClass(
      query.class_id,
    );
    const activeClassSubjectMap = await this.classRepo.findActiveClassSubjects(
      query.class_id,
      classRecord.academic_year_id,
    );

    const semester1 = semesters.find((s) => s.name === 'SEMESTER_1') ?? null;
    const semester2 = semesters.find((s) => s.name === 'SEMESTER_2') ?? null;

    const assignmentMap = new Map<string, (typeof assignments)[0]>();
    for (const a of assignments) {
      assignmentMap.set(`${a.subject_id}_${a.semester_id}`, a);
    }

    const subjects: ClassSubjectRowDto[] = yearSubjects.map((ys) => {
      const subject = ys.subject;
      const csEntry = activeClassSubjectMap.get(subject.id);
      const isActive = csEntry !== undefined ? csEntry : false;

      const s1 = semester1
        ? (() => {
            const a = assignmentMap.get(`${subject.id}_${semester1.id}`);
            return a
              ? {
                  semester_id: semester1.id,
                  assignment_id: a.id,
                  teacher_id: a.teacher.id,
                  teacher_name: a.teacher.full_name,
                  teacher_code: a.teacher.teacher_code,
                  status: 'ASSIGNED' as const,
                }
              : { semester_id: semester1.id, status: 'UNASSIGNED' as const };
          })()
        : null;

      const s2 = semester2
        ? (() => {
            const a = assignmentMap.get(`${subject.id}_${semester2.id}`);
            return a
              ? {
                  semester_id: semester2.id,
                  assignment_id: a.id,
                  teacher_id: a.teacher.id,
                  teacher_name: a.teacher.full_name,
                  teacher_code: a.teacher.teacher_code,
                  status: 'ASSIGNED' as const,
                }
              : { semester_id: semester2.id, status: 'UNASSIGNED' as const };
          })()
        : null;

      return {
        subject_id: subject.id,
        subject_code: subject.subject_code,
        subject_name: subject.name,
        subject_type: subject.subject_type,
        evaluation_type: subject.evaluation_type,
        grade_levels: subject.grade_levels,
        is_active: isActive,
        semester1: s1,
        semester2: s2,
      };
    });

    return {
      class: {
        id: classRecord.id,
        name: classRecord.name,
        grade_level: classRecord.grade_level,
        academic_year_id: classRecord.academic_year_id,
        academic_year_name: classRecord.academic_year.name,
      },
      subjects,
    };
  }

  async saveClassSubjects(
    adminId: number,
    classId: number,
    dto: SaveClassSubjectsRequestDto,
  ): Promise<SaveClassSubjectsResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] saveClassSubjects | admin_id=${adminId} | class_id=${classId}`,
    );

    const classRecord = await this.classRepo.findClassById(classId);
    if (!classRecord) throw new NotFoundException('Không tìm thấy lớp học');

    const semesters = await this.classRepo.getSemestersByYear(
      dto.academic_year_id,
    );
    const sem1 = semesters.find((s) => s.name === 'SEMESTER_1');
    const sem2 = semesters.find((s) => s.name === 'SEMESTER_2');

    let saved = 0;

    for (const subject of dto.subjects) {
      await this.classRepo.upsertClassSubject({
        class_id: classId,
        subject_id: subject.subject_id,
        academic_year_id: dto.academic_year_id,
        is_active: subject.is_active,
      });

      if (!subject.is_active) {
        if (sem1) {
          const result = await this.classRepo.deleteAssignmentSafe(
            classId,
            subject.subject_id,
            sem1.id,
          );
          if (result.reason === 'APPROVED_GRADEBOOK') {
            throw new ConflictException(
              `Không thể xóa phân công HK1 môn ${subject.subject_id}: đã có sổ điểm được duyệt`,
            );
          }
          if (result.reason === 'HAS_GRADES') {
            throw new ConflictException(
              `Không thể xóa phân công HK1 môn ${subject.subject_id}: đã có điểm`,
            );
          }
        }
        if (sem2) {
          const result = await this.classRepo.deleteAssignmentSafe(
            classId,
            subject.subject_id,
            sem2.id,
          );
          if (result.reason === 'APPROVED_GRADEBOOK') {
            throw new ConflictException(
              `Không thể xóa phân công HK2 môn ${subject.subject_id}: đã có sổ điểm được duyệt`,
            );
          }
          if (result.reason === 'HAS_GRADES') {
            throw new ConflictException(
              `Không thể xóa phân công HK2 môn ${subject.subject_id}: đã có điểm`,
            );
          }
        }
        saved++;
        continue;
      }

      if (sem1) {
        if (subject.semester1_teacher_id != null) {
          await this.classRepo.upsertAssignment({
            class_id: classId,
            subject_id: subject.subject_id,
            semester_id: sem1.id,
            teacher_id: subject.semester1_teacher_id,
            created_by_user_id: adminId,
          });
        } else {
          const result = await this.classRepo.deleteAssignmentSafe(
            classId,
            subject.subject_id,
            sem1.id,
          );
          if (result.reason === 'APPROVED_GRADEBOOK') {
            throw new ConflictException(
              `Không thể xóa phân công HK1 môn ${subject.subject_id}: đã có sổ điểm được duyệt`,
            );
          }
          if (result.reason === 'HAS_GRADES') {
            throw new ConflictException(
              `Không thể xóa phân công HK1 môn ${subject.subject_id}: đã có điểm`,
            );
          }
        }
      }

      if (sem2) {
        if (subject.semester2_teacher_id != null) {
          await this.classRepo.upsertAssignment({
            class_id: classId,
            subject_id: subject.subject_id,
            semester_id: sem2.id,
            teacher_id: subject.semester2_teacher_id,
            created_by_user_id: adminId,
          });
        } else {
          const result = await this.classRepo.deleteAssignmentSafe(
            classId,
            subject.subject_id,
            sem2.id,
          );
          if (result.reason === 'APPROVED_GRADEBOOK') {
            throw new ConflictException(
              `Không thể xóa phân công HK2 môn ${subject.subject_id}: đã có sổ điểm được duyệt`,
            );
          }
          if (result.reason === 'HAS_GRADES') {
            throw new ConflictException(
              `Không thể xóa phân công HK2 môn ${subject.subject_id}: đã có điểm`,
            );
          }
        }
      }

      saved++;
    }

    return { success: true, saved };
  }

  async applyToGrade(
    adminId: number,
    classId: number,
    dto: ApplyGradeRequestDto,
  ): Promise<ApplyGradeResponseDto> {
    this.logger.log(
      `[ADMIN_AUDIT] applyToGrade | admin_id=${adminId} | class_id=${classId}`,
    );

    const sourceClass = await this.classRepo.findClassById(classId);
    if (!sourceClass) throw new NotFoundException('Không tìm thấy lớp nguồn');

    const sourceSubjects =
      await this.classRepo.findAssignmentsForClass(classId);
    const sourceClassSubjects = await this.classRepo.findActiveClassSubjects(
      classId,
      dto.academic_year_id,
    );

    const targetClasses = await this.classRepo.findClassesByGradeLevel(
      sourceClass.grade_level,
      dto.academic_year_id,
    );

    const semesters = await this.classRepo.getSemestersByYear(
      dto.academic_year_id,
    );
    const sem1 = semesters.find((s) => s.name === 'SEMESTER_1');
    const sem2 = semesters.find((s) => s.name === 'SEMESTER_2');

    let applied = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const target of targetClasses) {
      if (target.id === classId) continue;

      const existingAssignments = await this.classRepo.findAssignmentsForClass(
        target.id,
      );
      if (existingAssignments.length > 0) {
        skipped++;
        continue;
      }

      try {
        for (const [subjectId, isActive] of sourceClassSubjects) {
          if (isActive) {
            await this.classRepo.upsertClassSubject({
              class_id: target.id,
              subject_id: subjectId,
              academic_year_id: dto.academic_year_id,
              is_active: true,
            });
          }
        }

        for (const assignment of sourceSubjects) {
          if (sem1 && assignment.semester_id === sem1.id) {
            await this.classRepo.upsertAssignment({
              class_id: target.id,
              subject_id: assignment.subject_id,
              semester_id: sem1.id,
              teacher_id: assignment.teacher_id,
              created_by_user_id: adminId,
            });
          }
          if (sem2 && assignment.semester_id === sem2.id) {
            await this.classRepo.upsertAssignment({
              class_id: target.id,
              subject_id: assignment.subject_id,
              semester_id: sem2.id,
              teacher_id: assignment.teacher_id,
              created_by_user_id: adminId,
            });
          }
        }
        applied++;
      } catch (err) {
        errors.push(
          `Lớp ${target.name}: ${err instanceof Error ? err.message : 'Lỗi không xác định'}`,
        );
      }
    }

    return { applied, skipped, errors };
  }
}
