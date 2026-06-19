import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GradeLevel, SemesterName } from '@prisma/client';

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
export class TeacherBookRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Resolve teacher record from user_id (JWT contains user.id under sub).
   * Returns teacher id, full name, and the user's active status.
   */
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

  /**
   * Fetch active homeroom assignments for a teacher.
   * Active criteria: end_date is null OR end_date >= current time.
   */
  async findActiveHomeroomAssignments(
    teacherId: number,
  ): Promise<ActiveHomeroomAssignment[]> {
    const rawAssignments = await this.prisma.homeroomAssignment.findMany({
      where: {
        teacher_id: teacherId,
        OR: [{ end_date: null }, { end_date: { gte: new Date() } }],
      },
      orderBy: { effective_date: 'desc' },
      take: 2, // Take 2 to detect duplicate active assignments if any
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
}
