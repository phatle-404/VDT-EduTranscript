import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SemesterName, GradeLevel } from '@prisma/client';

export interface ActiveHomeroomAssignment {
  id: number;
  effective_date: Date;
  end_date: Date | null;
  class: {
    id: number;
    class_code: string;
    name: string;
    grade_level: GradeLevel;
    academic_year: {
      id: number;
      name: string;
    };
  };
  semester: {
    id: number;
    name: SemesterName;
    academic_year: {
      id: number;
      name: string;
    };
  };
}

@Injectable()
export class TeacherBookSharedRepository {
  constructor(public readonly prisma: PrismaService) {}

  async findTeacherByUserId(userId: number) {
    return this.prisma.teacher.findUnique({
      where: { user_id: userId },
      select: {
        id: true,
        full_name: true,
        user: {
          select: {
            is_active: true,
          },
        },
      },
    });
  }

  async findActiveHomeroomAssignments(
    teacherId: number,
  ): Promise<ActiveHomeroomAssignment[]> {
    const rawAssignments = await this.prisma.homeroomAssignment.findMany({
      where: {
        teacher_id: teacherId,
        OR: [{ end_date: null }, { end_date: { gte: new Date() } }],
      },
      orderBy: { effective_date: 'desc' },
      take: 2,
      include: {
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
        semester: {
          select: {
            id: true,
            name: true,
            academic_year: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    return rawAssignments;
  }

  async transaction<T>(
    fn: (tx: import('@prisma/client').Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(fn);
  }
}
