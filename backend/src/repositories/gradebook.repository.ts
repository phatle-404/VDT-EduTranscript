import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  SemesterName,
  ClassStudentStatus,
  GradebookStatus,
  Prisma,
  Media,
  DisputeStatus,
} from '@prisma/client';

export interface StudentWithGrades {
  student_id: number;
  student_code: string;
  full_name: string;
  frequent_scores: (number | null)[];
  score_midterm: number | null;
  score_final: number | null;
  average_score: number | null;
  remark: string | null;
  score_proofs: Media[];
  student_grade_id?: number;
  is_disputed?: boolean;
  dispute_status?: DisputeStatus | null;
  dispute_reason?: string | null;
  dispute_reply?: string | null;
  dispute_id?: number | null;
}

@Injectable()
export class GradebookRepository {
  constructor(public readonly prisma: PrismaService) {}

  async findTeacherByUserId(userId: number) {
    return this.prisma.teacher.findUnique({
      where: { user_id: userId },
      select: {
        id: true,
        full_name: true,
        user: { select: { is_active: true } },
      },
    });
  }

  async findActiveClassesByTeacher(
    teacherId: number,
    academicYear: string,
    semester?: SemesterName,
  ) {
    return this.prisma.subjectAssignment.findMany({
      where: {
        teacher_id: teacherId,
        semester: {
          academic_year: { name: academicYear },
          ...(semester ? { name: semester } : {}),
        },
      },
      select: {
        class: {
          select: { id: true, name: true, grade_level: true },
        },
      },
      distinct: ['class_id'],
      orderBy: [{ class: { grade_level: 'asc' } }, { class: { name: 'asc' } }],
    });
  }

  async findSubjectAssignments(
    teacherId: number,
    academicYear: string,
    semester?: SemesterName,
    classId?: number,
  ) {
    return this.prisma.subjectAssignment.findMany({
      where: {
        teacher_id: teacherId,
        semester: {
          academic_year: { name: academicYear },
          ...(semester ? { name: semester } : {}),
        },
        ...(classId ? { class_id: classId } : {}),
      },
      select: {
        id: true,
        subject: {
          select: {
            id: true,
            name: true,
            evaluation_type: true,
            frequent_score_count: true,
          },
        },
        class: {
          select: { id: true, name: true, grade_level: true },
        },
        semester: {
          select: {
            id: true,
            name: true,
            academic_year: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ subject: { name: 'asc' } }, { class: { name: 'asc' } }],
    });
  }

  async findAssignmentById(assignmentId: number) {
    return this.prisma.subjectAssignment.findUnique({
      where: { id: assignmentId },
      select: {
        id: true,
        teacher_id: true,
        class_id: true,
        subject: {
          select: {
            id: true,
            name: true,
            evaluation_type: true,
            frequent_score_count: true,
          },
        },
        class: { select: { name: true } },
        semester: {
          select: {
            name: true,
            end_date: true,
            academic_year: { select: { name: true } },
          },
        },
      },
    });
  }

  async upsertGradebook(assignmentId: number) {
    return this.prisma.subjectGradebook.upsert({
      where: { subject_assignment_id: assignmentId },
      update: {},
      create: {
        subject_assignment_id: assignmentId,
        status: GradebookStatus.DRAFT,
      },
      select: { id: true, status: true },
    });
  }

  async findActiveStudentIdsByClassId(classId: number) {
    const rows = await this.prisma.classStudent.findMany({
      where: { class_id: classId, status: ClassStudentStatus.ACTIVE },
      select: { student_id: true },
      orderBy: { student_id: 'asc' },
    });
    return rows.map((r) => r.student_id);
  }

  async findStudentGradeIdsByGradebookId(gradebookId: number) {
    const rows = await this.prisma.studentGrade.findMany({
      where: { gradebook_id: gradebookId },
      select: { student_id: true },
    });
    return rows.map((r) => r.student_id);
  }

  async createEmptyStudentGrades(gradebookId: number, studentIds: number[]) {
    if (studentIds.length === 0) return;

    await this.prisma.studentGrade.createMany({
      data: studentIds.map((studentId) => ({
        gradebook_id: gradebookId,
        student_id: studentId,
      })),
      skipDuplicates: true,
    });
  }

  async findStudentsWithGrades(
    classId: number,
    gradebookId: number,
    frequentScoreCount: number,
    pageNo: number,
    pageSize: number,
  ): Promise<StudentWithGrades[]> {
    const offset = (pageNo - 1) * pageSize;

    const classStudents = await this.prisma.classStudent.findMany({
      where: { class_id: classId, status: ClassStudentStatus.ACTIVE },
      select: {
        student: {
          select: {
            id: true,
            student_code: true,
            full_name: true,
            student_grades: {
              where: { gradebook_id: gradebookId },
              select: {
                id: true,
                score_midterm: true,
                score_final: true,
                average_score: true,
                remark: true,
                score_proofs: true,
                dispute: true,
                frequent_scores: {
                  select: {
                    score_index: true,
                    score_value: true,
                    score_proofs: true,
                  },
                  orderBy: { score_index: 'asc' },
                },
              },
            },
          },
        },
      },
      orderBy: { student: { student_code: 'asc' } },
      skip: offset,
      take: pageSize,
    });

    return classStudents.map((cs): StudentWithGrades => {
      const { student_grades, ...student } = cs.student;
      const grade = student_grades[0];
      const scores = new Array<number | null>(frequentScoreCount).fill(null);

      if (grade) {
        for (const fs of grade.frequent_scores) {
          if (fs.score_index < frequentScoreCount) {
            scores[fs.score_index] = fs.score_value;
          }
        }
      }

      const midtermFinalProofs = grade?.score_proofs ?? [];
      const frequentProofs =
        grade?.frequent_scores.flatMap((fs) => fs.score_proofs) ?? [];

      return {
        student_id: student.id,
        student_code: student.student_code,
        full_name: student.full_name,
        frequent_scores: scores,
        score_midterm: grade?.score_midterm ?? null,
        score_final: grade?.score_final ?? null,
        average_score: grade?.average_score ?? null,
        remark: grade?.remark ?? null,
        score_proofs: [...midtermFinalProofs, ...frequentProofs],
        student_grade_id: grade?.id,
        is_disputed: !!grade?.dispute,
        dispute_status: grade?.dispute?.status ?? null,
        dispute_reason: grade?.dispute?.reason ?? null,
        dispute_reply: grade?.dispute?.reply ?? null,
        dispute_id: grade?.dispute?.id ?? null,
      };
    });
  }

  async findAssignmentsForExport(
    teacherId: number,
    academicYear: string,
    semester: SemesterName,
    subjectId: number,
    classId?: number,
  ) {
    return this.prisma.subjectAssignment.findMany({
      where: {
        teacher_id: teacherId,
        subject_id: subjectId,
        semester: {
          academic_year: { name: academicYear },
          name: semester,
        },
        ...(classId ? { class_id: classId } : {}),
      },
      select: {
        id: true,
        subject: {
          select: {
            id: true,
            name: true,
            evaluation_type: true,
            frequent_score_count: true,
          },
        },
        class: {
          select: { id: true, name: true },
        },
        semester: {
          select: {
            name: true,
            academic_year: { select: { name: true } },
          },
        },
      },
      orderBy: { class: { name: 'asc' } },
    });
  }

  async findStudentsWithGradesForExport(
    classId: number,
    gradebookId: number,
    frequentScoreCount: number,
  ): Promise<StudentWithGrades[]> {
    const classStudents = await this.prisma.classStudent.findMany({
      where: { class_id: classId, status: ClassStudentStatus.ACTIVE },
      select: {
        student: {
          select: {
            id: true,
            student_code: true,
            full_name: true,
            student_grades: {
              where: { gradebook_id: gradebookId },
              select: {
                id: true,
                score_midterm: true,
                score_final: true,
                average_score: true,
                remark: true,
                score_proofs: true,
                dispute: true,
                frequent_scores: {
                  select: {
                    score_index: true,
                    score_value: true,
                    score_proofs: true,
                  },
                  orderBy: { score_index: 'asc' },
                },
              },
            },
          },
        },
      },
      orderBy: { student: { student_code: 'asc' } },
    });

    return classStudents.map((cs): StudentWithGrades => {
      const { student_grades, ...student } = cs.student;
      const grade = student_grades[0];
      const scores = new Array<number | null>(frequentScoreCount).fill(null);

      if (grade) {
        for (const fs of grade.frequent_scores) {
          if (fs.score_index < frequentScoreCount) {
            scores[fs.score_index] = fs.score_value;
          }
        }
      }

      const midtermFinalProofs = grade?.score_proofs ?? [];
      const frequentProofs =
        grade?.frequent_scores.flatMap((fs) => fs.score_proofs) ?? [];

      return {
        student_id: student.id,
        student_code: student.student_code,
        full_name: student.full_name,
        frequent_scores: scores,
        score_midterm: grade?.score_midterm ?? null,
        score_final: grade?.score_final ?? null,
        average_score: grade?.average_score ?? null,
        remark: grade?.remark ?? null,
        score_proofs: [...midtermFinalProofs, ...frequentProofs],
        student_grade_id: grade?.id,
        is_disputed: !!grade?.dispute,
        dispute_status: grade?.dispute?.status ?? null,
        dispute_reason: grade?.dispute?.reason ?? null,
        dispute_reply: grade?.dispute?.reply ?? null,
        dispute_id: grade?.dispute?.id ?? null,
      };
    });
  }

  async findGradebookByAssignmentId(assignmentId: number) {
    return this.prisma.subjectGradebook.findUnique({
      where: { subject_assignment_id: assignmentId },
      select: {
        id: true,
        status: true,
        rejection_note: true,
        submitted_at: true,
        approved_at: true,
      },
    });
  }

  async updateGradebookStatus(
    gradebookId: number,
    status: GradebookStatus,
    extra: {
      rejection_note?: string | null;
      submitted_at?: Date | null;
      approved_at?: Date | null;
    } = {},
  ) {
    return this.prisma.subjectGradebook.update({
      where: { id: gradebookId },
      data: {
        status,
        ...extra,
      },
    });
  }

  async findStudentsByIds(ids: number[]) {
    if (ids.length === 0) return [];
    return this.prisma.student.findMany({
      where: { id: { in: ids } },
      select: { id: true, student_code: true },
    });
  }

  async resetFrequentScoreSequence(tx: Prisma.TransactionClient) {
    await tx.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"FrequentScores"', 'id'), COALESCE((SELECT MAX(id) FROM "FrequentScores"), 1))`,
    );
  }

  async findActiveStudentIdsByClassIdTx(
    classId: number,
    tx: Prisma.TransactionClient,
  ) {
    const rows = await tx.classStudent.findMany({
      where: { class_id: classId, status: ClassStudentStatus.ACTIVE },
      select: { student_id: true },
    });
    return rows.map((r) => r.student_id);
  }

  async findStudentGradeMapByGradebookIdTx(
    gradebookId: number,
    tx: Prisma.TransactionClient,
  ) {
    const rows = await tx.studentGrade.findMany({
      where: { gradebook_id: gradebookId },
      select: { student_id: true, id: true },
    });
    return new Map(rows.map((r) => [r.student_id, r.id]));
  }

  async createStudentGradesTx(
    gradebookId: number,
    studentIds: number[],
    tx: Prisma.TransactionClient,
  ) {
    if (studentIds.length === 0) return new Map<number, number>();
    await tx.studentGrade.createMany({
      data: studentIds.map((studentId) => ({
        gradebook_id: gradebookId,
        student_id: studentId,
      })),
      skipDuplicates: true,
    });
    const rows = await tx.studentGrade.findMany({
      where: { gradebook_id: gradebookId, student_id: { in: studentIds } },
      select: { student_id: true, id: true },
    });
    return new Map(rows.map((r) => [r.student_id, r.id]));
  }

  async updateStudentGradeTx(
    gradeId: number,
    data: {
      score_midterm: number | null;
      score_final: number | null;
      average_score: number | null;
      remark_result: import('@prisma/client').RemarkResult | null;
      remark: string | null;
    },
    tx: Prisma.TransactionClient,
  ) {
    await tx.studentGrade.update({ where: { id: gradeId }, data });
  }

  async upsertFrequentScoreTx(
    studentGradeId: number,
    scoreIndex: number,
    scoreValue: number | null,
    tx: Prisma.TransactionClient,
  ) {
    await tx.frequentScore.upsert({
      where: {
        student_grade_id_score_index: {
          student_grade_id: studentGradeId,
          score_index: scoreIndex,
        },
      },
      update: { score_value: scoreValue },
      create: {
        student_grade_id: studentGradeId,
        score_index: scoreIndex,
        score_value: scoreValue,
      },
    });
  }

  async deleteExcessFrequentScoresTx(
    studentGradeId: number,
    fromIndex: number,
    tx: Prisma.TransactionClient,
  ) {
    await tx.frequentScore.deleteMany({
      where: {
        student_grade_id: studentGradeId,
        score_index: { gte: fromIndex },
      },
    });
  }
}
