import { Test, TestingModule } from '@nestjs/testing';
import { AdminSubjectService } from '../modules/admin-subject/admin-subject.service';
import { AdminSubjectRepository } from '../modules/admin-subject/admin-subject.repository';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { makeSubject } from './fixtures/admin.fixtures';

describe('AdminSubjectService', () => {
  let service: AdminSubjectService;

  const mockRepo = {
    findSubjectsWithFilter: jest.fn(),
    countSummary: jest.fn(),
    findSubjectById: jest.fn(),
    findSubjectByCode: jest.fn(),
    createSubject: jest.fn(),
    updateSubject: jest.fn(),
    deleteSubject: jest.fn(),
    countSchoolYearSubjectBySubject: jest.fn(),
    countSubjectAssignmentBySubject: jest.fn(),
    countTeacherSubjectBySubject: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminSubjectService,
        { provide: AdminSubjectRepository, useValue: mockRepo },
      ],
    }).compile();

    service = module.get<AdminSubjectService>(AdminSubjectService);
    jest.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // getSubjects
  // ---------------------------------------------------------------------------
  describe('getSubjects', () => {
    it('should return paginated subject list', async () => {
      mockRepo.findSubjectsWithFilter.mockResolvedValue({
        subjects: [makeSubject()],
        total: 1,
      });
      mockRepo.countSummary.mockResolvedValue({
        total_all: 1,
        total_score: 1,
        total_remark: 0,
        total_core: 1,
        total_secondary: 0,
      });

      const result = await service.getSubjects(1, {});

      expect(result.data).toHaveLength(1);
      expect(result.pagination.total_items).toBe(1);
      expect(result.summary.total_all).toBe(1);
    });

    it('should pass filters to repository', async () => {
      mockRepo.findSubjectsWithFilter.mockResolvedValue({
        subjects: [],
        total: 0,
      });
      mockRepo.countSummary.mockResolvedValue({
        total_all: 0,
        total_score: 0,
        total_remark: 0,
        total_core: 0,
        total_secondary: 0,
      });

      await service.getSubjects(1, {
        search: 'toan',
        evaluation_type: 'SCORE',
        subject_type: 'CORE',
      });

      expect(mockRepo.findSubjectsWithFilter).toHaveBeenCalledWith({
        search: 'toan',
        evaluation_type: 'SCORE',
        subject_type: 'CORE',
      });
    });
  });

  // ---------------------------------------------------------------------------
  // createSubject
  // ---------------------------------------------------------------------------
  describe('createSubject', () => {
    it('should create subject successfully', async () => {
      mockRepo.findSubjectByCode.mockResolvedValue(null);
      mockRepo.createSubject.mockResolvedValue(makeSubject());

      const result = await service.createSubject(1, {
        subject_code: 'TOAN',
        name: 'Toán học',
        evaluation_type: 'SCORE',
        subject_type: 'CORE',
      });

      expect(result.subject_code).toBe('TOAN');
      expect(mockRepo.createSubject).toHaveBeenCalled();
    });

    it('should throw ConflictException when subject_code already exists', async () => {
      mockRepo.findSubjectByCode.mockResolvedValue(makeSubject());

      await expect(
        service.createSubject(1, {
          subject_code: 'TOAN',
          name: 'Toán học',
          evaluation_type: 'SCORE',
          subject_type: 'CORE',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ---------------------------------------------------------------------------
  // updateSubject
  // ---------------------------------------------------------------------------
  describe('updateSubject', () => {
    it('should update subject name successfully', async () => {
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.updateSubject.mockResolvedValue(
        makeSubject({ name: 'Toán nâng cao' }),
      );

      const result = await service.updateSubject(1, 1, {
        name: 'Toán nâng cao',
      });

      expect(result.name).toBe('Toán nâng cao');
    });

    it('should update frequent_score_count', async () => {
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.updateSubject.mockResolvedValue(
        makeSubject({ frequent_score_count: 4 }),
      );

      const result = await service.updateSubject(1, 1, {
        frequent_score_count: 4,
      });

      expect(result.frequent_score_count).toBe(4);
    });

    it('should throw NotFoundException when subject not found', async () => {
      mockRepo.findSubjectById.mockResolvedValue(null);

      await expect(
        service.updateSubject(1, 999, { name: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ---------------------------------------------------------------------------
  // deleteSubject
  // ---------------------------------------------------------------------------
  describe('deleteSubject', () => {
    it('should delete subject and return success message', async () => {
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.countSchoolYearSubjectBySubject.mockResolvedValue(0);
      mockRepo.countSubjectAssignmentBySubject.mockResolvedValue(0);
      mockRepo.countTeacherSubjectBySubject.mockResolvedValue(0);
      mockRepo.deleteSubject.mockResolvedValue(undefined);

      const result = await service.deleteSubject(1, 1);

      expect(result.message).toContain('xóa');
    });

    it('should throw NotFoundException when subject not found', async () => {
      mockRepo.findSubjectById.mockResolvedValue(null);

      await expect(service.deleteSubject(1, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when subject is referenced by year subjects', async () => {
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.countSchoolYearSubjectBySubject.mockResolvedValue(1);

      await expect(service.deleteSubject(1, 1)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw ConflictException when subject has assignments', async () => {
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.countSchoolYearSubjectBySubject.mockResolvedValue(0);
      mockRepo.countSubjectAssignmentBySubject.mockResolvedValue(1);

      await expect(service.deleteSubject(1, 1)).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
