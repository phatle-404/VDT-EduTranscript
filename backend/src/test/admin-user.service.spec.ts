import { Test, TestingModule } from '@nestjs/testing';
import { AdminUserService } from '../modules/admin-user/admin-user.service';
import { AdminUserRepository } from '../modules/admin-user/admin-user.repository';
import { AdminClassRepository } from '../modules/admin-class/admin-class.repository';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { GradeLevel } from '@prisma/client';
import { makeUser } from './fixtures/admin.fixtures';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('AdminUserService', () => {
  let service: AdminUserService;

  const mockRepo = {
    findUsersWithFilter: jest.fn(),
    countByRole: jest.fn(),
    findUserByUsername: jest.fn(),
    findUserById: jest.fn(),
    findStudentById: jest.fn(),
    findTeacherById: jest.fn(),
    findCurrentAcademicYear: jest.fn(),
    createUser: jest.fn(),
    updateUser: jest.fn(),

    createTeacherSubject: jest.fn(),
    findLastTeacherCode: jest.fn(),
    findLastStudentCode: jest.fn(),
    createTeacher: jest.fn(),
    createStudent: jest.fn(),
    createClassStudent: jest.fn(),

    transaction: jest.fn(),
  };

  const mockClassRepo = {
    findClassById: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminUserService,
        { provide: AdminUserRepository, useValue: mockRepo },
        { provide: AdminClassRepository, useValue: mockClassRepo },
      ],
    }).compile();

    service = module.get<AdminUserService>(AdminUserService);
    jest.clearAllMocks();
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');
  });

  // ---------------------------------------------------------------------------
  // getUsers
  // ---------------------------------------------------------------------------
  describe('getUsers', () => {
    it('should return paginated user list with summary', async () => {
      mockRepo.findUsersWithFilter.mockResolvedValue({
        users: [makeUser({ student: null, teacher: null })],
        total: 1,
      });
      mockRepo.countByRole.mockResolvedValue({
        total_all: 1,
        total_admin: 1,
        total_teacher: 0,
        total_student: 0,
      });

      const result = await service.getUsers(1, {});

      expect(result.data).toHaveLength(1);
      expect(result.pagination.total_items).toBe(1);
      expect(result.pagination.total_pages).toBe(1);
      expect(result.summary.total_all).toBe(1);
    });

    it('should map STUDENT user with detail_info', async () => {
      mockRepo.findUsersWithFilter.mockResolvedValue({
        users: [
          makeUser({
            role: 'STUDENT',
            student: {
              student_code: 'HS001',
              class_students: [
                { class: { name: '10A1', grade_level: 'GRADE_10' } },
              ],
            },
            teacher: null,
          }),
        ],
        total: 1,
      });
      mockRepo.countByRole.mockResolvedValue({
        total_all: 1,
        total_admin: 0,
        total_teacher: 0,
        total_student: 1,
      });

      const result = await service.getUsers(1, {});

      expect(result.data[0].detail_info).toEqual({
        student_code: 'HS001',
        class_name: '10A1',
        grade_level: 'GRADE_10',
      });
    });

    it('should map TEACHER user with detail_info', async () => {
      mockRepo.findUsersWithFilter.mockResolvedValue({
        users: [
          makeUser({
            role: 'TEACHER',
            student: null,
            teacher: {
              teacher_code: 'GV001',
              teacher_subjects: [
                {
                  subject: { name: 'Toán học' },
                  grade_levels: ['GRADE_10' as GradeLevel],
                },
              ],
            },
          }),
        ],
        total: 1,
      });
      mockRepo.countByRole.mockResolvedValue({
        total_all: 1,
        total_admin: 0,
        total_teacher: 1,
        total_student: 0,
      });

      const result = await service.getUsers(1, {});

      expect(result.data[0].detail_info).toEqual({
        teacher_code: 'GV001',
        subject_name: 'Toán học',
        grade_levels: ['GRADE_10'],
      });
    });

    it('should return detail_info = null when role is ADMIN', async () => {
      mockRepo.findUsersWithFilter.mockResolvedValue({
        users: [makeUser({ role: 'ADMIN', student: null, teacher: null })],
        total: 1,
      });
      mockRepo.countByRole.mockResolvedValue({
        total_all: 1,
        total_admin: 1,
        total_teacher: 0,
        total_student: 0,
      });

      const result = await service.getUsers(1, {});

      expect(result.data[0].detail_info).toBeNull();
    });

    it('should calculate totalPages correctly when total = 0', async () => {
      mockRepo.findUsersWithFilter.mockResolvedValue({ users: [], total: 0 });
      mockRepo.countByRole.mockResolvedValue({
        total_all: 0,
        total_admin: 0,
        total_teacher: 0,
        total_student: 0,
      });

      const result = await service.getUsers(1, {});

      expect(result.pagination.total_pages).toBe(1);
    });
  });

  // ---------------------------------------------------------------------------
  // createUser — ADMIN
  // ---------------------------------------------------------------------------
  describe('createUser — ADMIN', () => {
    it('should create ADMIN user successfully', async () => {
      mockRepo.transaction.mockImplementation(
        async (fn: (tx: unknown) => Promise<unknown>) => fn({}),
      );
      mockRepo.findUserByUsername.mockResolvedValue(null);
      mockRepo.createUser.mockResolvedValue(makeUser());

      const result = await service.createUser(1, {
        username: 'admin01',
        password: 'pass123',
        full_name: 'Admin User',
        role: 'ADMIN',
      });

      expect(result.username).toBe('admin01');
      expect(result.role).toBe('ADMIN');
      expect(bcrypt.hash).toHaveBeenCalledWith('pass123', 10);
    });

    it('should throw ConflictException when username already exists', async () => {
      mockRepo.transaction.mockImplementation(
        async (fn: (tx: unknown) => Promise<unknown>) => fn({}),
      );
      mockRepo.findUserByUsername.mockResolvedValue(makeUser());

      await expect(
        service.createUser(1, {
          username: 'admin01',
          password: 'pass123',
          full_name: 'Admin',
          role: 'ADMIN',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ---------------------------------------------------------------------------
  // createUser — STUDENT (tạo đồng thời)
  // ---------------------------------------------------------------------------
  describe('createUser — STUDENT', () => {
    const studentDto = {
      username: 'hs001',
      password: 'pass123',
      full_name: 'Hoc Sinh A',
      role: 'STUDENT' as const,
      class_id: 1,
    };

    function setupTransaction() {
      mockRepo.transaction.mockImplementation(
        async (fn: (tx: unknown) => Promise<unknown>) => fn({}),
      );
    }

    it('should create STUDENT user + Student + ClassStudent in transaction', async () => {
      setupTransaction();
      mockRepo.findUserByUsername.mockResolvedValue(null);
      mockClassRepo.findClassById.mockResolvedValue({
        id: 1,
        academic_year_id: 1,
      });
      mockRepo.findCurrentAcademicYear.mockResolvedValue({
        id: 1,
        name: '2025-2026',
      });
      mockRepo.createUser.mockResolvedValue(
        makeUser({ id: 10, role: 'STUDENT' }),
      );
      mockRepo.findLastStudentCode.mockResolvedValue(null);
      mockRepo.createStudent.mockResolvedValue({
        id: 5,
        student_code: 'HS2026001',
      });

      const result = await service.createUser(1, studentDto);

      expect(result.role).toBe('STUDENT');
      expect(mockRepo.transaction).toHaveBeenCalled();
      expect(mockRepo.createStudent).toHaveBeenCalled();
      expect(mockRepo.createClassStudent).toHaveBeenCalled();
    });

    it('should throw BadRequestException when class_id missing', async () => {
      await expect(
        service.createUser(1, { ...studentDto, class_id: undefined }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when class not found', async () => {
      mockClassRepo.findClassById.mockResolvedValue(null);

      await expect(service.createUser(1, studentDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when class not in current academic year', async () => {
      mockClassRepo.findClassById.mockResolvedValue({
        id: 1,
        academic_year_id: 1,
      });
      mockRepo.findCurrentAcademicYear.mockResolvedValue({
        id: 2,
        name: '2026-2027',
      });

      await expect(service.createUser(1, studentDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw ConflictException when username already exists', async () => {
      setupTransaction();
      mockRepo.findUserByUsername.mockResolvedValue(makeUser());
      mockClassRepo.findClassById.mockResolvedValue({
        id: 1,
        academic_year_id: 1,
      });
      mockRepo.findCurrentAcademicYear.mockResolvedValue({
        id: 1,
        name: '2025-2026',
      });

      await expect(service.createUser(1, studentDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // createUser — TEACHER (tạo đồng thời)
  // ---------------------------------------------------------------------------
  describe('createUser — TEACHER', () => {
    const teacherDto = {
      username: 'gv001',
      password: 'pass123',
      full_name: 'Giao Vien A',
      role: 'TEACHER' as const,
      subject_id: 1,
      grade_levels: ['GRADE_10'] as GradeLevel[],
    };

    function setupTransaction() {
      mockRepo.transaction.mockImplementation(
        async (fn: (tx: unknown) => Promise<unknown>) => fn({}),
      );
    }

    it('should create TEACHER user + Teacher + TeacherSubject in transaction', async () => {
      setupTransaction();
      mockRepo.findUserByUsername.mockResolvedValue(null);
      mockRepo.createUser.mockResolvedValue(
        makeUser({ id: 20, role: 'TEACHER' }),
      );
      mockRepo.findLastTeacherCode.mockResolvedValue(null);
      mockRepo.createTeacher.mockResolvedValue({
        id: 3,
        teacher_code: 'GV2026001',
      });

      const result = await service.createUser(1, teacherDto);

      expect(result.role).toBe('TEACHER');
      expect(mockRepo.transaction).toHaveBeenCalled();
      expect(mockRepo.createTeacher).toHaveBeenCalled();
      expect(mockRepo.createTeacherSubject).toHaveBeenCalled();
    });

    it('should throw BadRequestException when subject_id missing', async () => {
      await expect(
        service.createUser(1, { ...teacherDto, subject_id: undefined }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when grade_levels empty', async () => {
      await expect(
        service.createUser(1, { ...teacherDto, grade_levels: [] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException when username already exists', async () => {
      setupTransaction();
      mockRepo.findUserByUsername.mockResolvedValue(makeUser());

      await expect(service.createUser(1, teacherDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // updateUser
  // ---------------------------------------------------------------------------
  describe('updateUser', () => {
    it('should update full_name successfully', async () => {
      mockRepo.findUserById
        .mockResolvedValueOnce(makeUser())
        .mockResolvedValueOnce(makeUser({ full_name: 'New Name' }));

      const result = await service.updateUser(1, 1, { full_name: 'New Name' });

      expect(result.full_name).toBe('New Name');
      expect(mockRepo.updateUser).toHaveBeenCalled();
    });

    it('should reset password (hash new password)', async () => {
      mockRepo.findUserById
        .mockResolvedValueOnce(makeUser())
        .mockResolvedValueOnce(makeUser());

      await service.updateUser(1, 1, { password: 'newpass' });

      expect(bcrypt.hash).toHaveBeenCalledWith('newpass', 10);
      expect(mockRepo.updateUser).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ password_hash: 'hashed_password' }),
      );
    });

    it('should deactivate account (set is_active=false, deleted_at=now)', async () => {
      mockRepo.findUserById
        .mockResolvedValueOnce(makeUser())
        .mockResolvedValueOnce(makeUser({ is_active: false }));

      await service.updateUser(1, 1, { is_active: false });

      expect(mockRepo.updateUser).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ is_active: false }),
      );
    });

    it('should reactivate account (set is_active=true, deleted_at=null)', async () => {
      mockRepo.findUserById
        .mockResolvedValueOnce(makeUser({ is_active: false }))
        .mockResolvedValueOnce(makeUser({ is_active: true }));

      await service.updateUser(1, 1, { is_active: true });

      expect(mockRepo.updateUser).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ is_active: true, deleted_at: null }),
      );
    });

    it('should skip update when no fields provided', async () => {
      mockRepo.findUserById.mockResolvedValue(makeUser());

      await service.updateUser(1, 1, {});

      expect(mockRepo.updateUser).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when user not found', async () => {
      mockRepo.findUserById.mockResolvedValue(null);

      await expect(
        service.updateUser(1, 999, { full_name: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ---------------------------------------------------------------------------
  // deleteUser
  // ---------------------------------------------------------------------------
  describe('deleteUser', () => {
    it('should soft-delete user successfully', async () => {
      mockRepo.findUserById.mockResolvedValue(makeUser());

      const result = await service.deleteUser(1, 2);

      expect(result.message).toContain('vô hiệu hóa');
      expect(mockRepo.updateUser).toHaveBeenCalledWith(
        2,
        expect.objectContaining({ is_active: false }),
      );
    });

    it('should throw ForbiddenException when admin deletes themselves', async () => {
      await expect(service.deleteUser(1, 1)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException when user not found', async () => {
      mockRepo.findUserById.mockResolvedValue(null);

      await expect(service.deleteUser(1, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when user already deleted', async () => {
      mockRepo.findUserById.mockResolvedValue(
        makeUser({ deleted_at: new Date() }),
      );

      await expect(service.deleteUser(1, 2)).rejects.toThrow(ConflictException);
    });
  });
});
