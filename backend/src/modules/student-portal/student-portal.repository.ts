import { Injectable } from '@nestjs/common';
import { Prisma, EvaluationType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface StudentProfileRow {
  id: number;
  user_id: number | null;
  student_code: string;
  full_name: string;
  phone: string | null;
  national_id: string | null;
  gender: 'MALE' | 'FEMALE';
  ethnicity: string | null;
  status: 'ACTIVE' | 'TRANSFERRED_OUT' | 'DROPPED' | 'GRADUATED';
  parent_name: string | null;
  parent_phone: string | null;
  date_of_birth: Date | null;
  avatar: { image_url: string } | null;
  user: { username: string } | null;
  class_students: Array<{
    status: string;
    class: {
      id: number;
      class_code: string;
      name: string;
      grade_level: string;
      academic_year: {
        id: number;
        name: string;
      };
    };
  }>;
  addresses: Array<{
    street: string | null;
    address_type: string;
    province_code: string | null;
    ward_code: string | null;
    province: { name: string } | null;
    ward: { name: string } | null;
  }>;
}

export interface StudentGradeRow {
  id: number;
  score_midterm: number | null;
  score_final: number | null;
  average_score: number | null;
  remark: string | null;
  remark_result: string | null;
  gradebook: {
    subject_assignment: {
      subject: {
        id: number;
        subject_code: string;
        name: string;
        evaluation_type: EvaluationType;
      };
      semester: {
        id: number;
        name: string;
        academic_year: {
          id: number;
          name: string;
        };
      };
      class_id: number;
    };
  };
}

export interface StudentYearSummaryRow {
  id: number;
  year_average: number | null;
  academic_rank: string | null;
  is_promoted: boolean | null;
  class_id: number;
  academic_year_id: number;
}

@Injectable()
export class StudentPortalRepository {
  constructor(public readonly prisma: PrismaService) {}

  async findStudentProfile(userId: number): Promise<StudentProfileRow | null> {
    return this.prisma.student.findFirst({
      where: { user_id: userId, deleted_at: null },
      include: {
        avatar: { select: { image_url: true } },
        user: { select: { username: true } },
        addresses: {
          select: {
            street: true,
            address_type: true,
            province_code: true,
            ward_code: true,
            province: { select: { name: true } },
            ward: { select: { name: true } },
          },
          where: { address_type: 'PERMANENT' },
          take: 1,
        },
        class_students: {
          where: { status: 'ACTIVE' },
          select: {
            status: true,
            class: {
              select: {
                id: true,
                class_code: true,
                name: true,
                grade_level: true,
                academic_year: {
                  select: { id: true, name: true },
                },
              },
            },
          },
          take: 1,
        },
      },
    }) as unknown as StudentProfileRow | null;
  }

  async findStudentByUserId(userId: number) {
    return this.prisma.student.findFirst({
      where: { user_id: userId, deleted_at: null },
      select: { id: true, user_id: true, student_code: true, full_name: true },
    });
  }

  async updateStudent(studentId: number, data: Prisma.StudentUpdateInput) {
    return this.prisma.student.update({
      where: { id: studentId },
      data,
    });
  }

  async upsertPermanentAddress(
    studentId: number,
    street: string | null,
    provinceCode: string = '',
    wardCode: string = '',
  ) {
    return this.prisma.address.upsert({
      where: { student_id: studentId },
      update: { street, province_code: provinceCode, ward_code: wardCode },
      create: {
        student_id: studentId,
        province_code: provinceCode,
        ward_code: wardCode,
        street,
        address_type: 'PERMANENT',
      },
    });
  }

  async findActiveClassStudent(studentId: number) {
    return this.prisma.classStudent.findFirst({
      where: { student_id: studentId, status: 'ACTIVE' },
      select: {
        id: true,
        class_id: true,
        class: {
          select: {
            id: true,
            name: true,
            grade_level: true,
            academic_year: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });
  }

  async findStudentGrades(studentId: number, academicYearId: number) {
    return this.prisma.studentGrade.findMany({
      where: {
        student_id: studentId,
        gradebook: {
          subject_assignment: {
            semester: {
              academic_year_id: academicYearId,
            },
          },
        },
      },
      select: {
        id: true,
        score_midterm: true,
        score_final: true,
        average_score: true,
        remark: true,
        remark_result: true,
        gradebook: {
          select: {
            subject_assignment: {
              select: {
                subject: {
                  select: {
                    id: true,
                    subject_code: true,
                    name: true,
                    evaluation_type: true,
                  },
                },
                semester: {
                  select: {
                    id: true,
                    name: true,
                    academic_year: {
                      select: { id: true, name: true },
                    },
                  },
                },
                class_id: true,
              },
            },
          },
        },
      },
      orderBy: {
        gradebook: {
          subject_assignment: {
            subject: { name: 'asc' },
          },
        },
      },
    }) as unknown as StudentGradeRow[];
  }

  async findStudentYearSummary(studentId: number, classId: number, academicYearId: number): Promise<StudentYearSummaryRow | null> {
    return this.prisma.studentYearSummary.findFirst({
      where: {
        student_id: studentId,
        class_id: classId,
        academic_year_id: academicYearId,
      },
      select: {
        id: true,
        year_average: true,
        academic_rank: true,
        is_promoted: true,
        class_id: true,
        academic_year_id: true,
      },
    }) as unknown as StudentYearSummaryRow | null;
  }
}
