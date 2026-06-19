import { Test, TestingModule } from '@nestjs/testing';
import { TeacherBookService } from '../services/teacher-book.service';
import { TeacherBookRepository } from '../repositories/teacher-book.repository';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { GradeLevel, SemesterName } from '@prisma/client';

describe('TeacherBookService', () => {
  let service: TeacherBookService;
  let repository: jest.Mocked<TeacherBookRepository>;

  const mockTeacherBookRepository = {
    findTeacherByUserId: jest.fn(),
    findActiveHomeroomAssignments: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeacherBookService,
        {
          provide: TeacherBookRepository,
          useValue: mockTeacherBookRepository,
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
});
