import { Injectable } from '@nestjs/common';
import { GradeLevel, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminAssignmentRepository {
  constructor(private prisma: PrismaService) {}

  async findTeachersBySubject(subjectId: number, gradeLevel: string) {
    return this.prisma.teacherSubject.findMany({
      where: {
        subject_id: subjectId,
        grade_levels: { has: gradeLevel as GradeLevel },
        teacher: {
          deleted_at: null,
          user: { is_active: true },
        },
      },
      select: {
        teacher: {
          select: {
            id: true,
            teacher_code: true,
            full_name: true,
          },
        },
      },
    });
  }

  async findAssignmentById(id: number) {
    return this.prisma.subjectAssignment.findUnique({
      where: { id },
      include: {
        gradebooks: { select: { status: true } },
      },
    });
  }

  async findAssignmentByComposite(
    classId: number,
    subjectId: number,
    semesterId: number,
  ) {
    return this.prisma.subjectAssignment.findFirst({
      where: {
        class_id: classId,
        subject_id: subjectId,
        semester_id: semesterId,
      },
    });
  }

  async hasStudentGrades(assignmentId: number) {
    const count = await this.prisma.studentGrade.count({
      where: { gradebook: { subject_assignment_id: assignmentId } },
    });
    return count > 0;
  }

  async findClassById(id: number) {
    return this.prisma.class.findUnique({
      where: { id },
      select: { id: true, academic_year_id: true, grade_level: true },
    });
  }

  async findSubjectById(id: number) {
    return this.prisma.subject.findUnique({
      where: { id },
      select: { id: true },
    });
  }

  async findTeacherById(id: number) {
    return this.prisma.teacher.findUnique({
      where: { id },
      select: { id: true, full_name: true },
    });
  }

  async findTeacherSubject(teacherId: number, subjectId: number) {
    return this.prisma.teacherSubject.findUnique({
      where: {
        teacher_id_subject_id: { teacher_id: teacherId, subject_id: subjectId },
      },
      select: { grade_levels: true },
    });
  }

  async createAssignment(data: Prisma.SubjectAssignmentUncheckedCreateInput) {
    return this.prisma.subjectAssignment.create({ data });
  }

  async updateAssignment(
    id: number,
    data: Prisma.SubjectAssignmentUncheckedUpdateInput,
  ) {
    return this.prisma.subjectAssignment.update({ where: { id }, data });
  }

  async deleteAssignment(id: number) {
    return this.prisma.subjectAssignment.delete({ where: { id } });
  }

  async countStudentGradesByAssignment(assignmentId: number) {
    return this.prisma.studentGrade.count({
      where: { gradebook: { subject_assignment_id: assignmentId } },
    });
  }

  async transaction<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(fn);
  }
}
