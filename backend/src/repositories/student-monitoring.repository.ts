import { Injectable } from '@nestjs/common';
import {
  Prisma,
  ClassStudentStatus,
  SemesterName,
  DisputeStatus,
  AcademicRank,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type StudentWithMonitoring = Prisma.StudentGetPayload<{
  include: {
    term_summaries: {
      include: {
        semester: true;
      };
    };
    year_summaries: true;
    student_grades: {
      include: {
        gradebook: {
          include: {
            subject_assignment: {
              include: {
                subject: true;
                semester: true;
              };
            };
          };
        };
        dispute: true;
      };
    };
  };
}>;

export type StudentGradeWithDetail = Prisma.StudentGradeGetPayload<{
  include: {
    gradebook: {
      include: {
        subject_assignment: {
          include: {
            subject: true;
          };
        };
      };
    };
    frequent_scores: true;
    dispute: true;
  };
}>;

@Injectable()
export class StudentMonitoringRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMonitoringData(
    classId: number,
    search?: string,
  ): Promise<StudentWithMonitoring[]> {
    return this.prisma.student.findMany({
      where: {
        class_students: {
          some: {
            class_id: classId,
            status: ClassStudentStatus.ACTIVE,
          },
        },
        deleted_at: null,
        ...(search && {
          OR: [
            { full_name: { contains: search, mode: 'insensitive' } },
            { student_code: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      include: {
        term_summaries: {
          where: { class_id: classId },
          include: {
            semester: true,
          },
        },
        year_summaries: {
          where: { class_id: classId },
        },
        student_grades: {
          where: {
            gradebook: {
              subject_assignment: {
                class_id: classId,
              },
            },
          },
          include: {
            gradebook: {
              include: {
                subject_assignment: {
                  include: {
                    subject: true,
                    semester: true,
                  },
                },
              },
            },
            dispute: true,
          },
        },
      },
      orderBy: { student_code: 'asc' },
    });
  }

  async findStudentTermDetail(
    studentId: number,
    classId: number,
    semesterId: number,
  ): Promise<StudentGradeWithDetail[]> {
    return this.prisma.studentGrade.findMany({
      where: {
        student_id: studentId,
        gradebook: {
          subject_assignment: {
            class_id: classId,
            semester_id: semesterId,
          },
        },
      },
      include: {
        gradebook: {
          include: {
            subject_assignment: {
              include: {
                subject: true,
              },
            },
          },
        },
        frequent_scores: {
          orderBy: { score_index: 'asc' },
        },
        dispute: true,
      },
    });
  }

  async findDisputeByGradeId(studentGradeId: number) {
    return await this.prisma.gradeDispute.findUnique({
      where: { student_grade_id: studentGradeId },
    });
  }

  async createDispute(studentGradeId: number, reason: string) {
    return await this.prisma.gradeDispute.create({
      data: {
        student_grade_id: studentGradeId,
        reason,
        status: DisputeStatus.PENDING,
      },
    });
  }

  async verifyTerm(
    studentId: number,
    classId: number,
    semesterId: number,
    totalAverage: number | null,
    academicRank: AcademicRank | null,
  ) {
    return this.prisma.studentTermSummary.upsert({
      where: {
        student_id_class_id_semester_id: {
          student_id: studentId,
          class_id: classId,
          semester_id: semesterId,
        },
      },
      update: {
        is_verified: true,
        total_average: totalAverage,
        academic_rank: academicRank,
        computed_at: new Date(),
      },
      create: {
        student_id: studentId,
        class_id: classId,
        semester_id: semesterId,
        is_verified: true,
        total_average: totalAverage,
        academic_rank: academicRank,
        computed_at: new Date(),
      },
    });
  }

  async findSubjectAssignmentsByClassAndYear(
    classId: number,
    academicYearId: number,
  ) {
    return this.prisma.subjectAssignment.findMany({
      where: {
        class_id: classId,
        semester: {
          academic_year_id: academicYearId,
        },
      },
      include: {
        subject: true,
      },
    });
  }

  async findSemesterByNameAndYear(
    termName: SemesterName,
    academicYearId: number,
  ) {
    return this.prisma.semester.findFirst({
      where: {
        name: termName,
        academic_year_id: academicYearId,
      },
    });
  }

  async findActiveStudentInClass(studentId: number, classId: number) {
    return this.prisma.classStudent.findFirst({
      where: {
        student_id: studentId,
        class_id: classId,
        status: ClassStudentStatus.ACTIVE,
      },
      include: {
        student: true,
      },
    });
  }

  async findStudentTermSummaryByClass(
    studentId: number,
    classId: number,
    semesterId: number,
  ) {
    return this.prisma.studentTermSummary.findFirst({
      where: {
        student_id: studentId,
        class_id: classId,
        semester_id: semesterId,
      },
    });
  }

  async findStudentGradeWithSemester(gradeId: number) {
    return this.prisma.studentGrade.findUnique({
      where: { id: gradeId },
      include: {
        gradebook: {
          include: {
            subject_assignment: {
              select: {
                id: true,
                class_id: true,
                semester: true,
              },
            },
          },
        },
      },
    });
  }

  async findDisputeById(disputeId: number) {
    return this.prisma.gradeDispute.findUnique({
      where: { id: disputeId },
      include: {
        student_grade: {
          include: {
            gradebook: {
              include: {
                subject_assignment: true,
              },
            },
          },
        },
      },
    });
  }

  async updateDispute(
    disputeId: number,
    data: Prisma.GradeDisputeUpdateInput,
    extraWhere?: { status?: DisputeStatus },
  ) {
    return this.prisma.gradeDispute.update({
      where: {
        id: disputeId,
        ...(extraWhere?.status !== undefined
          ? { status: extraWhere.status }
          : {}),
      },
      data,
    });
  }

  async findSubjectAssignmentsByClassAndSemester(
    classId: number,
    semesterId: number,
  ) {
    return this.prisma.subjectAssignment.findMany({
      where: {
        class_id: classId,
        semester_id: semesterId,
      },
    });
  }

  async findVerifiedStudentTermSummary(
    studentId: number,
    classId: number,
    semesterId: number,
  ) {
    return this.prisma.studentTermSummary.findFirst({
      where: {
        student_id: studentId,
        class_id: classId,
        semester_id: semesterId,
        is_verified: true,
      },
    });
  }

  async findStudentGradesForYear(
    studentId: number,
    classId: number,
    academicYearId: number,
  ) {
    return this.prisma.studentGrade.findMany({
      where: {
        student_id: studentId,
        gradebook: {
          subject_assignment: {
            class_id: classId,
            semester: { academic_year_id: academicYearId },
          },
        },
      },
      include: {
        gradebook: {
          include: {
            subject_assignment: {
              include: {
                subject: true,
                semester: true,
              },
            },
          },
        },
      },
    });
  }

  async findSubjectAssignmentsByClassAndSemesterWithSubject(
    classId: number,
    semesterId: number,
  ) {
    return this.prisma.subjectAssignment.findMany({
      where: { class_id: classId, semester_id: semesterId },
      include: { subject: true },
    });
  }

  async findGradebookBySubjectAssignment(subjectAssignmentId: number) {
    return this.prisma.subjectGradebook.findFirst({
      where: { subject_assignment_id: subjectAssignmentId },
    });
  }

  async findActiveStudentsWithGrades(classId: number, gradebookId: number) {
    return this.prisma.classStudent.findMany({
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
                score_midterm: true,
                score_final: true,
                average_score: true,
                remark_result: true,
                frequent_scores: {
                  select: {
                    score_index: true,
                    score_value: true,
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
  }
}
