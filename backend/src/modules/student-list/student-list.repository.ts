import { Injectable } from '@nestjs/common';
import {
  Prisma,
  ClassStudentStatus,
  Gender,
  Ethnicity,
  Media,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { GetStudentsQueryDto } from '../teacher-book/dto/teacher-book.dto';

export interface ClassStudentRow {
  id: number;
  status: ClassStudentStatus;
  enrolled_date: Date;
  end_date: Date | null;
  student: {
    id: number;
    student_code: string;
    full_name: string;
    gender: Gender;
    date_of_birth: Date | null;
    ethnicity: Ethnicity | null;
    parent_name: string | null;
    parent_phone: string | null;
    avatar: Media | null;
    addresses: Array<{
      id: number;
      province_code: string;
      ward_code: string | null;
      street: string | null;
      address_type: string;
      province: { full_name: string } | null;
      ward: { full_name: string | null } | null;
    }>;
  };
}

@Injectable()
export class StudentListRepository {
  constructor(public readonly prisma: PrismaService) {}

  async findStudentsByClassId(
    classId: number,
    query: GetStudentsQueryDto,
  ): Promise<{
    students: ClassStudentRow[];
    total: number;
    count_active: number;
    count_transferred: number;
    count_withdrawn: number;
  }> {
    const classStudentStatus =
      query.class_student_status ?? ClassStudentStatus.ACTIVE;

    const studentFilter: Prisma.StudentWhereInput = {
      deleted_at: null,
      ...(query.gender && { gender: query.gender }),
      ...(query.student_code && {
        student_code: { contains: query.student_code, mode: 'insensitive' },
      }),
      ...(query.full_name && {
        full_name: { contains: query.full_name, mode: 'insensitive' },
      }),
      ...(query.ethnicity && { ethnicity: query.ethnicity }),
    };

    const baseWhere: Prisma.ClassStudentWhereInput = {
      class_id: classId,
      ...(Object.keys(studentFilter).length > 1 && { student: studentFilter }),
    };

    const where: Prisma.ClassStudentWhereInput = {
      ...baseWhere,
      status: classStudentStatus,
    };

    const orderBy: Prisma.ClassStudentOrderByWithRelationInput[] = [];
    if (query.sort_by === 'student_code') {
      orderBy.push({ student: { student_code: query.sort_dir } });
    } else {
      orderBy.push({ student: { full_name: query.sort_dir } });
    }

    const skip = (query.page_no! - 1) * query.page_size!;
    const take = query.page_size!;

    const [students, total, statusGroups] = await Promise.all([
      this.prisma.classStudent.findMany({
        where,
        orderBy,
        skip,
        take,
        select: {
          id: true,
          status: true,
          enrolled_date: true,
          end_date: true,
          student: {
            select: {
              id: true,
              student_code: true,
              full_name: true,
              gender: true,
              date_of_birth: true,
              ethnicity: true,
              parent_name: true,
              parent_phone: true,
              avatar: true,
              addresses: {
                select: {
                  id: true,
                  province_code: true,
                  ward_code: true,
                  street: true,
                  address_type: true,
                  province: { select: { full_name: true } },
                  ward: { select: { full_name: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.classStudent.count({ where }),
      this.prisma.classStudent.groupBy({
        by: ['status'],
        where: baseWhere,
        _count: { _all: true },
      }),
    ]);

    let count_active = 0;
    let count_transferred = 0;
    let count_withdrawn = 0;

    for (const group of statusGroups) {
      const cnt = group._count._all;
      if (group.status === ClassStudentStatus.ACTIVE) {
        count_active = cnt;
      } else if (group.status === ClassStudentStatus.TRANSFERRED) {
        count_transferred = cnt;
      } else if (group.status === ClassStudentStatus.WITHDRAWN) {
        count_withdrawn = cnt;
      }
    }

    return {
      students,
      total,
      count_active,
      count_transferred,
      count_withdrawn,
    };
  }

  async findStudentByNationalId(
    nationalIdHash: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    return client.student.findFirst({
      where: { national_id_hash: nationalIdHash, deleted_at: null },
    });
  }

  async lockClassById(classId: number, tx: Prisma.TransactionClient) {
    await tx.$executeRaw`SELECT * FROM "Classes" WHERE id = ${classId} FOR UPDATE`;
  }

  async findLastStudentCodeByPrefix(
    prefix: string,
    tx: Prisma.TransactionClient,
  ): Promise<string | null> {
    const records = await tx.student.findMany({
      where: { student_code: { startsWith: prefix } },
      select: { student_code: true },
      orderBy: { student_code: 'desc' },
      take: 1,
    });
    return records.length > 0 ? records[0].student_code : null;
  }

  async createAddress(
    data: Prisma.AddressUncheckedCreateInput,
    tx: Prisma.TransactionClient,
  ) {
    return tx.address.create({ data });
  }

  async createStudent(
    data: Prisma.StudentUncheckedCreateInput,
    tx: Prisma.TransactionClient,
  ) {
    return tx.student.create({ data });
  }

  async createClassStudent(
    data: Prisma.ClassStudentUncheckedCreateInput,
    tx: Prisma.TransactionClient,
  ) {
    return tx.classStudent.create({ data });
  }

  async findClassStudentById(classStudentId: number, classId: number) {
    return this.prisma.classStudent.findFirst({
      where: {
        id: classStudentId,
        class_id: classId,
      },
      include: {
        student: {
          include: {
            avatar: true,
            addresses: {
              include: {
                province: true,
                ward: true,
              },
            },
          },
        },
      },
    });
  }

  async findActiveClassStudentsForExport(classId: number) {
    return this.prisma.classStudent.findMany({
      where: { class_id: classId, status: 'ACTIVE' },
      select: {
        student: {
          select: {
            id: true,
            student_code: true,
            full_name: true,
            gender: true,
            date_of_birth: true,
            ethnicity: true,
            phone: true,
            national_id: true,
            parent_name: true,
            parent_phone: true,
            addresses: {
              select: {
                province_code: true,
                ward_code: true,
                street: true,
                province: { select: { full_name: true } },
                ward: { select: { full_name: true } },
              },
            },
          },
        },
      },
      orderBy: { student: { full_name: 'asc' } },
    });
  }

  async findClassStudentByStudentCode(classId: number, studentCode: string) {
    return this.prisma.classStudent.findFirst({
      where: {
        class_id: classId,
        student: { student_code: studentCode },
      },
    });
  }

  async findClassStudentByName(
    classId: number,
    fullName: string,
    dateOfBirth: Date | null,
  ) {
    return this.prisma.classStudent.findFirst({
      where: {
        class_id: classId,
        student: {
          full_name: fullName.trim().toUpperCase(),
          date_of_birth: dateOfBirth || null,
        },
      },
    });
  }

  async upsertAddress(data: {
    studentId: number;
    provinceCode: string;
    wardCode: string | null;
    street: string | null;
  }) {
    return this.prisma.address.upsert({
      where: { student_id: data.studentId },
      update: {
        province_code: data.provinceCode,
        ward_code: data.wardCode,
        street: data.street,
      },
      create: {
        student_id: data.studentId,
        province_code: data.provinceCode,
        ward_code: data.wardCode,
        street: data.street,
        address_type: 'PERMANENT',
      },
    });
  }

  async deleteAddressByStudentId(
    studentId: number,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    return client.address.delete({ where: { student_id: studentId } });
  }

  async findAcademicYearByName(name: string) {
    return this.prisma.academicYear.findUnique({
      where: { name },
      include: { semesters: true },
    });
  }

  async createAcademicYear(data: {
    name: string;
    start_year: number;
    end_year: number;
  }) {
    return this.prisma.academicYear.create({
      data: {
        name: data.name,
        start_year: data.start_year,
        end_year: data.end_year,
        semesters: {
          create: [{ name: 'SEMESTER_1' }, { name: 'SEMESTER_2' }],
        },
      },
      include: { semesters: true },
    });
  }

  async findClassByCode(classCode: string) {
    return this.prisma.class.findUnique({
      where: { class_code: classCode },
    });
  }

  async createClass(data: {
    class_code: string;
    name: string;
    grade_level: import('@prisma/client').GradeLevel;
    academic_year_id: number;
  }) {
    return this.prisma.class.create({ data });
  }

  async findHomeroomAssignment(data: {
    teacher_id: number;
    class_id: number;
    semester_id: number;
  }) {
    return this.prisma.homeroomAssignment.findFirst({ where: data });
  }

  async createHomeroomAssignment(data: {
    teacher_id: number;
    class_id: number;
    semester_id: number;
    created_by_user_id: number;
    effective_date: Date;
  }) {
    return this.prisma.homeroomAssignment.create({ data });
  }
}
