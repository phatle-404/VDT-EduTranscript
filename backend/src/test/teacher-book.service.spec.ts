import { Test, TestingModule } from '@nestjs/testing';
import { TeacherBookService } from '../services/teacher-book.service';
import { TeacherBookRepository } from '../repositories/teacher-book.repository';
import { UserRepository } from '../repositories/user.repository';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  GradeLevel,
  SemesterName,
  ClassStudentStatus,
  Gender,
  Prisma,
  Ethnicity,
} from '@prisma/client';
import { encrypt } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';

describe('TeacherBookService', () => {
  let service: TeacherBookService;
  let repository: jest.Mocked<TeacherBookRepository>;

  const mockTeacherBookRepository = {
    findTeacherByUserId: jest.fn(),
    findActiveHomeroomAssignments: jest.fn(),
    findStudentsByClassId: jest.fn(),
    findStudentByNationalId: jest.fn(),
    lockClassById: jest.fn(),
    findLastStudentCodeByPrefix: jest.fn(),
    createAddress: jest.fn(),
    createStudent: jest.fn(),
    createClassStudent: jest.fn(),
  };

  const mockUserRepository = {
    findUserByUsername: jest.fn(),
    findUserById: jest.fn(),
    createUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeacherBookService,
        {
          provide: TeacherBookRepository,
          useValue: mockTeacherBookRepository,
        },
        {
          provide: UserRepository,
          useValue: mockUserRepository,
        },
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn(
              (
                cb: (tx: Prisma.TransactionClient) => Promise<unknown>,
              ): Promise<unknown> =>
                cb({
                  $executeRaw: jest.fn(),
                  student: {
                    findMany: jest.fn(),
                    findFirst: jest.fn(),
                    create: jest.fn(),
                  },
                  user: { findUnique: jest.fn(), create: jest.fn() },
                  address: { create: jest.fn() },
                  classStudent: { create: jest.fn() },
                } as unknown as Prisma.TransactionClient),
            ),
          },
        },
      ],
    }).compile();

    service = module.get<TeacherBookService>(TeacherBookService);
    repository = module.get(TeacherBookRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getHomeroomClass', () => {
    it('should throw NotFoundException if teacher profile does not exist', async () => {
      repository.findTeacherByUserId.mockResolvedValue(null);

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        new NotFoundException('Không tìm thấy hồ sơ giáo viên của bạn'),
      );
      expect(
        mockTeacherBookRepository.findTeacherByUserId,
      ).toHaveBeenCalledWith(1);
    });

    it('should throw ForbiddenException if teacher user is inactive', async () => {
      repository.findTeacherByUserId.mockResolvedValue({
        id: 2,
        full_name: 'Teacher Test',
        user: { is_active: false },
      });

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá'),
      );
    });

    it('should throw NotFoundException if teacher has no homeroom assignment', async () => {
      repository.findTeacherByUserId.mockResolvedValue({
        id: 2,
        full_name: 'Teacher Test',
        user: { is_active: true },
      });
      repository.findActiveHomeroomAssignments.mockResolvedValue([]);

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        new NotFoundException('Bạn chưa được giao lớp chủ nhiệm'),
      );
      expect(
        mockTeacherBookRepository.findActiveHomeroomAssignments,
      ).toHaveBeenCalledWith(2);
    });

    it('should throw ConflictException if teacher has multiple active homeroom assignments', async () => {
      repository.findTeacherByUserId.mockResolvedValue({
        id: 2,
        full_name: 'Teacher Test',
        user: { is_active: true },
      });
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        { id: 10 } as any,
        { id: 11 } as any,
      ]);

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        new ConflictException(
          'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
        ),
      );
    });

    it('should return HomeroomClassDto if teacher has exactly one active homeroom assignment', async () => {
      const mockAssignment = {
        id: 12,
        effective_date: new Date('2025-09-01'),
        end_date: null,
        class: {
          id: 5,
          class_code: '12A1-2526',
          name: '12A1',
          grade_level: GradeLevel.GRADE_12,
          academic_year: { id: 2, name: '2025-2026' },
        },
        semester: {
          id: 3,
          name: SemesterName.SEMESTER_1,
          academic_year: { id: 2, name: '2025-2026' },
        },
      };

      repository.findTeacherByUserId.mockResolvedValue({
        id: 2,
        full_name: 'Teacher Test',
        user: { is_active: true },
      });
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);

      const result = await service.getHomeroomClass(1);

      expect(result).toEqual({
        homeroom_assignment_id: 12,
        teacher_id: 2,
        class_id: 5,
        class_code: '12A1-2526',
        class_name: '12A1',
        grade_level: GradeLevel.GRADE_12,
        semester_id: 3,
        semester_name: SemesterName.SEMESTER_1,
        academic_year_id: 2,
        academic_year_name: '2025-2026',
        effective_date: mockAssignment.effective_date,
        end_date: null,
      });
    });
  });

  describe('getStudents', () => {
    const mockQuery = {
      page_no: 1,
      page_size: 10,
      sort_by: 'full_name' as const,
      sort_dir: 'asc' as const,
    };

    const mockTeacher = {
      id: 2,
      full_name: 'Teacher Test',
      user: { is_active: true },
    };

    const mockAssignment = {
      id: 12,
      effective_date: new Date('2025-09-01'),
      end_date: null,
      class: {
        id: 5,
        class_code: '12A1-2526',
        name: '12A1',
        grade_level: GradeLevel.GRADE_12,
        academic_year: { id: 2, name: '2025-2026' },
      },
      semester: {
        id: 3,
        name: SemesterName.SEMESTER_1,
        academic_year: { id: 2, name: '2025-2026' },
      },
    };

    it('should throw NotFoundException if teacher profile does not exist', async () => {
      repository.findTeacherByUserId.mockResolvedValue(null);

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new NotFoundException('Không tìm thấy hồ sơ giáo viên của bạn'),
      );
    });

    it('should throw ForbiddenException if teacher user is inactive', async () => {
      repository.findTeacherByUserId.mockResolvedValue({
        id: 2,
        full_name: 'Teacher Test',
        user: { is_active: false },
      });

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá'),
      );
    });

    it('should throw NotFoundException if teacher has no homeroom assignment', async () => {
      repository.findTeacherByUserId.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([]);

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new NotFoundException('Bạn chưa được giao lớp chủ nhiệm'),
      );
    });

    it('should throw ConflictException if teacher has multiple active homeroom assignments', async () => {
      repository.findTeacherByUserId.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
        mockAssignment,
      ]);

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new ConflictException(
          'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
        ),
      );
    });

    it('should throw InternalServerErrorException if repository findStudentsByClassId throws', async () => {
      repository.findTeacherByUserId.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findStudentsByClassId.mockRejectedValue(
        new Error('DB connection fail'),
      );

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new InternalServerErrorException(
          'Lỗi hệ thống khi truy vấn danh sách học sinh',
        ),
      );
    });

    it('should throw BadRequestException if page_no is greater than total_pages', async () => {
      repository.findTeacherByUserId.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findStudentsByClassId.mockResolvedValue({
        students: [],
        total: 0,
        count_active: 0,
        count_transferred: 0,
        count_withdrawn: 0,
      });

      await expect(
        service.getStudents(1, { ...mockQuery, page_no: 5 }),
      ).rejects.toThrow(
        new BadRequestException(
          'page_no không hợp lệ, tổng số trang hiện tại là 1',
        ),
      );
    });

    it('should return students list and pagination meta, masking parent phones', async () => {
      const mockStudents = [
        {
          id: 1,
          status: ClassStudentStatus.ACTIVE,
          enrolled_date: new Date('2025-09-01'),
          end_date: null,
          student: {
            id: 101,
            student_code: 'HS0001',
            full_name: 'Nguyen An',
            gender: Gender.MALE,
            date_of_birth: new Date('2010-01-01'),
            ethnicity: Ethnicity.KINH,
            parent_name: 'Nguyen Binh',
            parent_phone: encrypt('0901234567'),
            image_url: null,
          },
        },
      ];

      repository.findTeacherByUserId.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findStudentsByClassId.mockResolvedValue({
        students: mockStudents,
        total: 1,
        count_active: 1,
        count_transferred: 0,
        count_withdrawn: 0,
      });

      const result = await service.getStudents(1, mockQuery);

      expect(result).toEqual({
        class_id: 5,
        class_name: '12A1',
        page_no: 1,
        page_size: 10,
        total: 1,
        total_pages: 1,
        count_active: 1,
        count_transferred: 0,
        count_withdrawn: 0,
        students: [
          {
            class_student_id: 1,
            student_id: 101,
            student_code: 'HS0001',
            full_name: 'Nguyen An',
            gender: Gender.MALE,
            ethnicity: Ethnicity.KINH,
            class_student_status: ClassStudentStatus.ACTIVE,
            parent_name: 'Nguyen Binh',
            parent_phone: '090***4567',
            image_url: null,
            date_of_birth: new Date('2010-01-01'),
            enrolled_date: mockStudents[0].enrolled_date,
            end_date: null,
          },
        ],
      });
    });
  });
});
