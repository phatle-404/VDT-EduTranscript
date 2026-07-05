import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminYearSubjectRepository {
  constructor(private prisma: PrismaService) {}

  async findAcademicYearById(id: number) {
    return this.prisma.academicYear.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
  }

  async findAllSubjects() {
    return this.prisma.subject.findMany({
      select: {
        id: true,
        subject_code: true,
        name: true,
        evaluation_type: true,
        subject_type: true,
        frequent_score_count: true,
        grade_levels: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findYearSubjectsByAcademicYear(academicYearId: number) {
    return this.prisma.schoolYearSubject.findMany({
      where: { academic_year_id: academicYearId },
      select: {
        id: true,
        subject_id: true,
      },
    });
  }

  async findPreviousAcademicYear(currentId: number) {
    return this.prisma.academicYear.findFirst({
      where: { id: { lt: currentId } },
      orderBy: { id: 'desc' },
      select: { id: true },
    });
  }

  async findYearSubjectsByAcademicYearFull(academicYearId: number) {
    return this.prisma.schoolYearSubject.findMany({
      where: { academic_year_id: academicYearId },
      select: {
        subject_id: true,
      },
    });
  }

  async findYearSubjectById(id: number) {
    return this.prisma.schoolYearSubject.findUnique({ where: { id } });
  }

  async findYearSubjectByComposite(academicYearId: number, subjectId: number) {
    return this.prisma.schoolYearSubject.findUnique({
      where: {
        academic_year_id_subject_id: {
          academic_year_id: academicYearId,
          subject_id: subjectId,
        },
      },
    });
  }

  async createYearSubject(data: Prisma.SchoolYearSubjectUncheckedCreateInput) {
    return this.prisma.schoolYearSubject.create({ data });
  }

  async deleteYearSubject(id: number) {
    return this.prisma.schoolYearSubject.delete({ where: { id } });
  }

  async countSubjectAssignmentsByYearSubject(
    schoolYearSubjectId: number,
    academicYearId: number,
  ) {
    const yearSubject = await this.prisma.schoolYearSubject.findUnique({
      where: { id: schoolYearSubjectId },
      select: { subject_id: true },
    });
    if (!yearSubject) return 0;

    return this.prisma.subjectAssignment.count({
      where: {
        subject_id: yearSubject.subject_id,
        class: { academic_year_id: academicYearId },
      },
    });
  }

  async countStudentGradesByYearSubject(
    schoolYearSubjectId: number,
    academicYearId: number,
  ) {
    const yearSubject = await this.prisma.schoolYearSubject.findUnique({
      where: { id: schoolYearSubjectId },
      select: { subject_id: true },
    });
    if (!yearSubject) return 0;

    return this.prisma.studentGrade.count({
      where: {
        gradebook: {
          subject_assignment: {
            subject_id: yearSubject.subject_id,
            class: { academic_year_id: academicYearId },
          },
        },
      },
    });
  }

  async getDeactivationBlockers(
    academicYearId: number,
    subjectIds: number[],
  ): Promise<{
    assignmentCounts: Map<number, number>;
    gradeCounts: Map<number, number>;
  }> {
    if (subjectIds.length === 0) {
      return {
        assignmentCounts: new Map(),
        gradeCounts: new Map(),
      };
    }

    const assignmentRows = await this.prisma.subjectAssignment.groupBy({
      by: ['subject_id'],
      where: {
        subject_id: { in: subjectIds },
        class: { academic_year_id: academicYearId },
      },
      _count: true,
    });

    const assignmentCounts = new Map<number, number>();
    for (const row of assignmentRows) {
      assignmentCounts.set(row.subject_id, row._count);
    }

    const assignmentGradeRows = await this.prisma.subjectAssignment.findMany({
      where: {
        subject_id: { in: subjectIds },
        class: { academic_year_id: academicYearId },
      },
      select: {
        subject_id: true,
        gradebooks: {
          select: {
            _count: { select: { student_grades: true } },
          },
        },
      },
    });

    const gradeCounts = new Map<number, number>();
    for (const a of assignmentGradeRows) {
      const total = a.gradebooks.reduce(
        (sum, g) => sum + g._count.student_grades,
        0,
      );
      if (total > 0) {
        gradeCounts.set(
          a.subject_id,
          (gradeCounts.get(a.subject_id) ?? 0) + total,
        );
      }
    }

    return { assignmentCounts, gradeCounts };
  }
}
