import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Gender, Prisma } from '@prisma/client';
import { AdminUserRepository } from '../repositories/admin-user.repository';
import { AdminClassRepository } from '../repositories/admin-class.repository';
import {
  GetAdminUsersQueryDto,
  CreateAdminUserDto,
  UpdateAdminUserDto,
  GetAdminUsersResponseDto,
  AdminUserListItemDto,
  AdminUserDetailDto,
} from '../dtos/admin-user.dto';

@Injectable()
export class AdminUserService {
  private readonly logger = new Logger(AdminUserService.name);

  constructor(
    private readonly userRepo: AdminUserRepository,
    private readonly classRepo: AdminClassRepository,
  ) {}

  async getUsers(
    adminId: number,
    query: GetAdminUsersQueryDto,
  ): Promise<GetAdminUsersResponseDto> {
    this.logger.log(`[ADMIN_AUDIT] getUsers | admin_id=${adminId}`);

    const { users, total } = await this.userRepo.findUsersWithFilter(query);
    const summary = await this.userRepo.countByRole();

    const pageNo = query.page_no ?? 1;
    const pageSize = query.page_size ?? 20;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);

    const data: AdminUserListItemDto[] = users.map((u) => {
      let detailInfo: AdminUserListItemDto['detail_info'] = null;
      let gender: string | undefined;

      if (u.role === 'STUDENT' && u.student) {
        const cs = u.student.class_students?.[0];
        gender = u.student.gender;
        detailInfo = {
          student_code: u.student.student_code,
          class_name: cs?.class?.name ?? '',
          grade_level: cs?.class?.grade_level ?? ('GRADE_10' as any),
        };
      } else if (u.role === 'TEACHER' && u.teacher) {
        const ts = u.teacher.teacher_subjects?.[0];
        gender = u.teacher.gender;
        detailInfo = {
          teacher_code: u.teacher.teacher_code,
          subject_name: ts?.subject?.name ?? '',
          grade_levels: ts?.grade_levels ?? [],
        };
      }

      return {
        id: u.id,
        username: u.username,
        full_name: u.full_name ?? '',
        role: u.role,
        is_active: u.is_active,
        created_at: u.created_at,
        updated_at: u.updated_at,
        gender,
        detail_info: detailInfo,
      };
    });

    return {
      data,
      pagination: {
        page_no: pageNo,
        page_size: pageSize,
        total_pages: totalPages,
        total_items: total,
      },
      summary,
    };
  }

  private async generateTeacherCode(tx?: Prisma.TransactionClient) {
    const year = new Date().getFullYear();
    const prefix = `GV${year}`;
    const last = await this.userRepo.findLastTeacherCode(prefix, tx);
    let seq = 1;
    if (last) {
      const num = parseInt(last.slice(prefix.length), 10);
      if (!isNaN(num)) seq = num + 1;
    }
    return `${prefix}${String(seq).padStart(3, '0')}`;
  }

  private async generateStudentCode(tx?: Prisma.TransactionClient) {
    const year = new Date().getFullYear();
    const prefix = `HS${year}`;
    const last = await this.userRepo.findLastStudentCode(prefix, tx);
    let seq = 1;
    if (last) {
      const num = parseInt(last.slice(prefix.length), 10);
      if (!isNaN(num)) seq = num + 1;
    }
    return `${prefix}${String(seq).padStart(3, '0')}`;
  }

  async createUser(
    adminId: number,
    dto: CreateAdminUserDto,
  ): Promise<AdminUserDetailDto> {
    this.logger.log(
      `[ADMIN_AUDIT] createUser | admin_id=${adminId} | username=${dto.username} | role=${dto.role}`,
    );

    if (dto.role === 'TEACHER') {
      if (!dto.subject_id) throw new BadRequestException('Thiếu subject_id');
      if (!dto.grade_levels || dto.grade_levels.length === 0) {
        throw new BadRequestException('Thiếu grade_levels');
      }
    }

    if (dto.role === 'STUDENT') {
      if (!dto.class_id) throw new BadRequestException('Thiếu class_id');
      const classRecord = await this.classRepo.findClassById(dto.class_id);
      if (!classRecord) throw new NotFoundException('Không tìm thấy lớp học');
      const currentYear = await this.userRepo.findCurrentAcademicYear();
      if (!currentYear || classRecord.academic_year_id !== currentYear.id) {
        throw new BadRequestException('Lớp không thuộc năm học hiện tại');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    if (dto.role === 'TEACHER') {
      return this.userRepo.transaction(async (tx) => {
        const existing = await this.userRepo.findUserByUsername(
          dto.username,
          tx,
        );
        if (existing) {
          throw new ConflictException('Tên đăng nhập đã tồn tại trên hệ thống');
        }

        const user = await this.userRepo.createUser(
          {
            username: dto.username,
            password_hash: passwordHash,
            full_name: dto.full_name,
            role: dto.role,
          },
          tx,
        );

        const teacherCode =
          dto.teacher_code || (await this.generateTeacherCode(tx));

        const teacher = await this.userRepo.createTeacher(
          {
            user_id: user.id,
            teacher_code: teacherCode,
            full_name: dto.full_name,
            phone: dto.phone ?? null,
            national_id: teacherCode,
            gender: dto.gender ?? Gender.MALE,
          },
          tx,
        );

        await this.userRepo.createTeacherSubject(
          {
            teacher_id: teacher.id,
            subject_id: dto.subject_id!,
            grade_levels: dto.grade_levels!,
          },
          tx,
        );

        this.logger.log(
          `[ADMIN_AUDIT] createUser success | admin_id=${adminId} | user_id=${user.id} | role=TEACHER | code=${teacherCode}`,
        );

        return {
          id: user.id,
          username: user.username,
          full_name: user.full_name ?? '',
          role: user.role,
          is_active: user.is_active,
          created_at: user.created_at,
          teacher_id: teacher.id,
          subject_id: dto.subject_id,
          grade_levels: dto.grade_levels,
        };
      });
    }

    if (dto.role === 'STUDENT') {
      return this.userRepo.transaction(async (tx) => {
        const existing = await this.userRepo.findUserByUsername(
          dto.username,
          tx,
        );
        if (existing) {
          throw new ConflictException('Tên đăng nhập đã tồn tại trên hệ thống');
        }

        const user = await this.userRepo.createUser(
          {
            username: dto.username,
            password_hash: passwordHash,
            full_name: dto.full_name,
            role: dto.role,
          },
          tx,
        );

        const studentCode =
          dto.student_code || (await this.generateStudentCode(tx));

        const student = await this.userRepo.createStudent(
          {
            user_id: user.id,
            student_code: studentCode,
            full_name: dto.full_name,
            phone: dto.phone ?? null,
            gender: dto.gender ?? Gender.MALE,
            status: 'ACTIVE',
          },
          tx,
        );

        await this.userRepo.createClassStudent(
          {
            class_id: dto.class_id!,
            student_id: student.id,
            status: 'ACTIVE',
            enrolled_date: new Date(),
          },
          tx,
        );

        this.logger.log(
          `[ADMIN_AUDIT] createUser success | admin_id=${adminId} | user_id=${user.id} | role=STUDENT | code=${studentCode}`,
        );

        return {
          id: user.id,
          username: user.username,
          full_name: user.full_name ?? '',
          role: user.role,
          is_active: user.is_active,
          created_at: user.created_at,
          student_id: student.id,
          class_id: dto.class_id,
        };
      });
    }

    return this.userRepo.transaction(async (tx) => {
      const existing = await this.userRepo.findUserByUsername(dto.username, tx);
      if (existing) {
        throw new ConflictException('Tên đăng nhập đã tồn tại trên hệ thống');
      }

      const user = await this.userRepo.createUser(
        {
          username: dto.username,
          password_hash: passwordHash,
          full_name: dto.full_name,
          role: dto.role,
        },
        tx,
      );

      this.logger.log(
        `[ADMIN_AUDIT] createUser success | admin_id=${adminId} | user_id=${user.id} | role=ADMIN`,
      );

      return {
        id: user.id,
        username: user.username,
        full_name: user.full_name ?? '',
        role: user.role,
        is_active: user.is_active,
        created_at: user.created_at,
      };
    });
  }

  async updateUser(
    adminId: number,
    userId: number,
    dto: UpdateAdminUserDto,
  ): Promise<AdminUserDetailDto> {
    this.logger.log(
      `[ADMIN_AUDIT] updateUser | admin_id=${adminId} | target_user_id=${userId}`,
    );

    const user = await this.userRepo.findUserById(userId);
    if (!user)
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');

    const updateData: Prisma.UserUpdateInput = {};

    if (dto.full_name !== undefined) {
      updateData.full_name = dto.full_name;
    }

    if (dto.password !== undefined) {
      this.logger.warn(
        `[ADMIN_AUDIT][PASSWORD_RESET] updateUser | admin_id=${adminId} | target_user_id=${userId}`,
      );
      updateData.password_hash = await bcrypt.hash(dto.password, 10);
    }

    if (dto.is_active !== undefined) {
      updateData.is_active = dto.is_active;
      if (dto.is_active === false) {
        this.logger.warn(
          `[ADMIN_AUDIT][ACCOUNT_LOCK] updateUser | admin_id=${adminId} | target_user_id=${userId}`,
        );
        updateData.deleted_at = new Date();
      } else {
        this.logger.warn(
          `[ADMIN_AUDIT][ACCOUNT_REACTIVATE] updateUser | admin_id=${adminId} | target_user_id=${userId}`,
        );
        updateData.deleted_at = null;
      }
    }

    if (Object.keys(updateData).length > 0) {
      await this.userRepo.updateUser(userId, updateData);
    }

    if (dto.gender !== undefined && user.role === 'STUDENT') {
      await this.userRepo.updateStudentGender(userId, dto.gender);
    }

    if (dto.gender !== undefined && user.role === 'TEACHER') {
      await this.userRepo.updateTeacherGender(userId, dto.gender);
    }

    const updatedUser = await this.userRepo.findUserById(userId);

    this.logger.log(
      `[ADMIN_AUDIT] updateUser success | admin_id=${adminId} | target_user_id=${userId}`,
    );

    return {
      id: updatedUser!.id,
      username: updatedUser!.username,
      full_name: updatedUser!.full_name ?? '',
      role: updatedUser!.role,
      is_active: updatedUser!.is_active,
      created_at: updatedUser!.created_at,
    };
  }

  async deleteUser(
    adminId: number,
    userId: number,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[ADMIN_AUDIT] deleteUser | admin_id=${adminId} | target_user_id=${userId}`,
    );

    if (adminId === userId) {
      throw new ForbiddenException(
        'Không thể vô hiệu hóa tài khoản của chính mình',
      );
    }

    const user = await this.userRepo.findUserById(userId);
    if (!user)
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');

    if (user.deleted_at) {
      throw new ConflictException('Tài khoản đã bị vô hiệu hóa trước đó');
    }

    await this.userRepo.updateUser(userId, {
      is_active: false,
      deleted_at: new Date(),
    });

    this.logger.warn(
      `[ADMIN_AUDIT][ACCOUNT_LOCK] deleteUser | admin_id=${adminId} | target_user_id=${userId}`,
    );

    return { message: 'Tài khoản đã được vô hiệu hóa' };
  }
}
