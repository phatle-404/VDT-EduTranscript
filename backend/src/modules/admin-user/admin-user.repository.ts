import { Injectable } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { GetAdminUsersQueryDto } from './dto/admin-user.dto';

@Injectable()
export class AdminUserRepository {
  constructor(private prisma: PrismaService) {}

  async findUsersWithFilter(query: GetAdminUsersQueryDto) {
    const {
      page_no = 1,
      page_size = 20,
      search,
      role,
      is_active,
      start_date,
      end_date,
      sort_by = 'created_at',
      sort_order = 'desc',
    } = query;

    const dateFilter =
      start_date || end_date
        ? {
            ...(start_date && { gte: start_date }),
            ...(end_date && { lte: end_date }),
          }
        : undefined;

    const where: Prisma.UserWhereInput = {
      deleted_at: null,
      ...(role && { role }),
      ...(is_active !== undefined && { is_active }),
      ...(dateFilter && { created_at: dateFilter }),
      ...(search && {
        OR: [
          { username: { contains: search, mode: 'insensitive' } },
          { full_name: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const orderBy: Prisma.UserOrderByWithRelationInput =
      sort_by === 'username'
        ? { username: sort_order as Prisma.SortOrder }
        : sort_by === 'full_name'
          ? { full_name: sort_order as Prisma.SortOrder }
          : { created_at: sort_order as Prisma.SortOrder };

    const skip = (page_no - 1) * page_size;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy,
        skip,
        take: page_size,
        select: {
          id: true,
          username: true,
          full_name: true,
          role: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          student: {
            select: {
              student_code: true,
              gender: true,
              class_students: {
                where: { status: 'ACTIVE' },
                select: {
                  class: { select: { name: true, grade_level: true } },
                },
                take: 1,
              },
            },
          },
          teacher: {
            select: {
              teacher_code: true,
              gender: true,
              teacher_subjects: {
                select: {
                  subject: { select: { name: true } },
                  grade_levels: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { users, total };
  }

  async countByRole() {
    const base = { deleted_at: null } as Prisma.UserWhereInput;
    const [total_all, total_admin, total_teacher, total_student] =
      await Promise.all([
        this.prisma.user.count({ where: base }),
        this.prisma.user.count({ where: { ...base, role: UserRole.ADMIN } }),
        this.prisma.user.count({ where: { ...base, role: UserRole.TEACHER } }),
        this.prisma.user.count({ where: { ...base, role: UserRole.STUDENT } }),
      ]);
    return { total_all, total_admin, total_teacher, total_student };
  }

  async findUserByUsername(username: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.user.findUnique({ where: { username } });
  }

  async findUserById(id: number, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.user.findUnique({ where: { id } });
  }

  async findStudentById(id: number) {
    return this.prisma.student.findUnique({
      where: { id },
      select: { id: true, user_id: true, full_name: true },
    });
  }

  async findTeacherById(id: number) {
    return this.prisma.teacher.findUnique({
      where: { id },
      select: { id: true, user_id: true, full_name: true },
    });
  }

  async findTeacherSubject(teacherId: number, subjectId: number) {
    return this.prisma.teacherSubject.findUnique({
      where: {
        teacher_id_subject_id: { teacher_id: teacherId, subject_id: subjectId },
      },
    });
  }

  async findCurrentAcademicYear() {
    const year = await this.prisma.academicYear.findFirst({
      orderBy: { start_year: 'desc' },
      select: { id: true, name: true },
    });
    return year;
  }

  async createUser(
    data: Prisma.UserUncheckedCreateInput,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    return client.user.create({ data });
  }

  async updateUser(
    id: number,
    data: Prisma.UserUpdateInput,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    return client.user.update({ where: { id }, data });
  }

  async createTeacherSubject(
    data: Prisma.TeacherSubjectUncheckedCreateInput,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    return client.teacherSubject.create({ data });
  }

  async updateTeacherSubject(
    teacherId: number,
    subjectId: number,
    data: Prisma.TeacherSubjectUpdateInput,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    return client.teacherSubject.update({
      where: {
        teacher_id_subject_id: { teacher_id: teacherId, subject_id: subjectId },
      },
      data,
    });
  }

  async updateStudentGender(
    userId: number,
    gender: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    return client.student.updateMany({
      where: { user_id: userId },
      data: { gender: gender as any },
    });
  }

  async updateTeacherGender(
    userId: number,
    gender: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    return client.teacher.updateMany({
      where: { user_id: userId },
      data: { gender: gender as any },
    });
  }

  async findActiveClassStudents(classId: number) {
    return this.prisma.classStudent.findMany({
      where: { class_id: classId, status: 'ACTIVE' },
      select: { student_id: true },
    });
  }

  async transaction<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  // --- Auto-generate code helpers ---

  async findLastTeacherCode(prefix: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    const result = await client.teacher.findFirst({
      where: { teacher_code: { startsWith: prefix } },
      orderBy: { teacher_code: 'desc' },
      select: { teacher_code: true },
    });
    return result?.teacher_code ?? null;
  }

  async findLastStudentCode(prefix: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    const result = await client.student.findFirst({
      where: { student_code: { startsWith: prefix } },
      orderBy: { student_code: 'desc' },
      select: { student_code: true },
    });
    return result?.student_code ?? null;
  }

  async createTeacher(
    data: Prisma.TeacherUncheckedCreateInput,
    tx: Prisma.TransactionClient,
  ) {
    return tx.teacher.create({ data });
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
}
