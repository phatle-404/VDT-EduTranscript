import { Injectable } from '@nestjs/common';
import { Prisma, GradeLevel } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { GetAdminClassesQueryDto } from './dto/admin-class.dto';

@Injectable()
export class AdminClassRepository {
  constructor(private prisma: PrismaService) {}

  async findClassesWithFilter(query: GetAdminClassesQueryDto) {
    const {
      page_no = 1,
      page_size = 30,
      academic_year_id,
      grade_level,
      search,
      sort_by = 'name',
      sort_order = 'asc',
    } = query;

    const where: Prisma.ClassWhereInput = {
      ...(academic_year_id && { academic_year_id }),
      ...(grade_level && { grade_level }),
      ...(search && {
        OR: [
          { class_code: { contains: search, mode: 'insensitive' } },
          { name: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const orderBy: Prisma.ClassOrderByWithRelationInput =
      sort_by === 'class_code'
        ? { class_code: sort_order as Prisma.SortOrder }
        : { name: sort_order as Prisma.SortOrder };

    const skip = (page_no - 1) * page_size;

    const [classes, total] = await Promise.all([
      this.prisma.class.findMany({
        where,
        orderBy,
        skip,
        take: page_size,
        select: {
          id: true,
          class_code: true,
          name: true,
          grade_level: true,
          academic_year_id: true,
          academic_year: { select: { name: true } },
          class_students: {
            where: { status: 'ACTIVE' },
            select: { id: true },
          },
        },
      }),
      this.prisma.class.count({ where }),
    ]);

    return { classes, total };
  }

  async countSummaryByGradeLevel(academicYearId?: number) {
    const base: Prisma.ClassWhereInput = academicYearId
      ? { academic_year_id: academicYearId }
      : {};

    const [total_all, total_grade_10, total_grade_11, total_grade_12] =
      await Promise.all([
        this.prisma.class.count({ where: base }),
        this.prisma.class.count({
          where: { ...base, grade_level: GradeLevel.GRADE_10 },
        }),
        this.prisma.class.count({
          where: { ...base, grade_level: GradeLevel.GRADE_11 },
        }),
        this.prisma.class.count({
          where: { ...base, grade_level: GradeLevel.GRADE_12 },
        }),
      ]);

    return { total_all, total_grade_10, total_grade_11, total_grade_12 };
  }

  async findClassById(id: number) {
    return this.prisma.class.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        grade_level: true,
        academic_year_id: true,
        academic_year: { select: { name: true } },
      },
    });
  }

  async findSubjectsForClass(academicYearId: number) {
    return this.prisma.schoolYearSubject.findMany({
      where: { academic_year_id: academicYearId },
      select: {
        subject: {
          select: {
            id: true,
            subject_code: true,
            name: true,
            evaluation_type: true,
            subject_type: true,
            grade_levels: true,
          },
        },
      },
    });
  }

  async findSemestersByAcademicYear(academicYearId: number) {
    return this.prisma.semester.findMany({
      where: { academic_year_id: academicYearId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async findAssignmentsForClass(classId: number) {
    return this.prisma.subjectAssignment.findMany({
      where: { class_id: classId },
      select: {
        subject_id: true,
        semester_id: true,
        id: true,
        teacher_id: true,
        teacher: { select: { id: true, full_name: true, teacher_code: true } },
      },
    });
  }

  async getSemestersByYear(academicYearId: number) {
    return this.prisma.semester.findMany({
      where: { academic_year_id: academicYearId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async upsertAssignment(data: {
    class_id: number;
    subject_id: number;
    semester_id: number;
    teacher_id: number;
    created_by_user_id: number;
  }) {
    return this.prisma.subjectAssignment.upsert({
      where: {
        class_id_subject_id_semester_id: {
          class_id: data.class_id,
          subject_id: data.subject_id,
          semester_id: data.semester_id,
        },
      },
      update: { teacher_id: data.teacher_id },
      create: {
        class_id: data.class_id,
        subject_id: data.subject_id,
        semester_id: data.semester_id,
        teacher_id: data.teacher_id,
        created_by_user_id: data.created_by_user_id,
      },
    });
  }

  async deleteAssignmentSafe(
    classId: number,
    subjectId: number,
    semesterId: number,
  ) {
    const assignment = await this.prisma.subjectAssignment.findFirst({
      where: {
        class_id: classId,
        subject_id: subjectId,
        semester_id: semesterId,
      },
      include: {
        gradebooks: {
          select: { status: true },
        },
      },
    });

    if (!assignment) return { deleted: false };

    if (assignment.gradebooks.some((g) => g.status === 'APPROVED')) {
      return { deleted: false, reason: 'APPROVED_GRADEBOOK' };
    }

    const hasGrades = await this.prisma.studentGrade.findFirst({
      where: {
        gradebook: {
          subject_assignment_id: assignment.id,
        },
      },
    });

    if (hasGrades) {
      return { deleted: false, reason: 'HAS_GRADES' };
    }

    await this.prisma.$transaction([
      this.prisma.studentGrade.deleteMany({
        where: {
          gradebook: {
            subject_assignment_id: assignment.id,
          },
        },
      }),
      this.prisma.subjectGradebook.deleteMany({
        where: { subject_assignment_id: assignment.id },
      }),
      this.prisma.subjectAssignment.delete({
        where: { id: assignment.id },
      }),
    ]);

    return { deleted: true };
  }

  async findClassByIdFull(id: number) {
    return this.prisma.class.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        grade_level: true,
        academic_year_id: true,
        academic_year: { select: { name: true } },
      },
    });
  }

  async findClassesByGradeLevel(gradeLevel: string, academicYearId: number) {
    return this.prisma.class.findMany({
      where: {
        grade_level: gradeLevel as GradeLevel,
        academic_year_id: academicYearId,
      },
      select: { id: true, name: true },
    });
  }

  async findActiveClassSubjects(
    classId: number,
    academicYearId: number,
  ): Promise<Map<number, boolean>> {
    const rows = await this.prisma.classSubject.findMany({
      where: { class_id: classId, academic_year_id: academicYearId },
      select: { subject_id: true, is_active: true },
    });
    const map = new Map<number, boolean>();
    for (const r of rows) {
      map.set(r.subject_id, r.is_active);
    }
    return map;
  }

  async upsertClassSubject(data: {
    class_id: number;
    subject_id: number;
    academic_year_id: number;
    is_active: boolean;
  }) {
    return this.prisma.classSubject.upsert({
      where: {
        class_id_subject_id_academic_year_id: {
          class_id: data.class_id,
          subject_id: data.subject_id,
          academic_year_id: data.academic_year_id,
        },
      },
      update: { is_active: data.is_active },
      create: {
        class_id: data.class_id,
        subject_id: data.subject_id,
        academic_year_id: data.academic_year_id,
        is_active: data.is_active,
      },
    });
  }

  async findClassSubjectRow(
    classId: number,
    subjectId: number,
    academicYearId: number,
  ) {
    return this.prisma.classSubject.findUnique({
      where: {
        class_id_subject_id_academic_year_id: {
          class_id: classId,
          subject_id: subjectId,
          academic_year_id: academicYearId,
        },
      },
      select: { id: true, is_active: true },
    });
  }

  async deleteClassSubject(
    classId: number,
    subjectId: number,
    academicYearId: number,
  ) {
    await this.prisma.classSubject.deleteMany({
      where: {
        class_id: classId,
        subject_id: subjectId,
        academic_year_id: academicYearId,
      },
    });
  }
}
