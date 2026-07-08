import { Test, TestingModule } from '@nestjs/testing';
import { AdminYearSubjectService } from '../modules/admin-year-subject/admin-year-subject.service';
import { AdminYearSubjectRepository } from '../modules/admin-year-subject/admin-year-subject.repository';
import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  makeSubject,
  makeAcademicYear,
  makeYearSubject,
} from './fixtures/admin.fixtures';

describe('AdminYearSubjectService', () => {
  let service: AdminYearSubjectService;

  const mockRepo = {
    findAcademicYearById: jest.fn(),
    findAllSubjects: jest.fn(),
    findYearSubjectsByAcademicYear: jest.fn(),
    findYearSubjectById: jest.fn(),
    findYearSubjectByComposite: jest.fn(),
    createYearSubject: jest.fn(),
    deleteYearSubject: jest.fn(),
    countSubjectAssignmentsByYearSubject: jest.fn(),
    countStudentGradesByYearSubject: jest.fn(),
    findPreviousAcademicYear: jest.fn().mockResolvedValue(null),
    findYearSubjectsByAcademicYearFull: jest.fn().mockResolvedValue([]),
    getDeactivationBlockers: jest.fn().mockResolvedValue({
      assignmentCounts: new Map(),
      gradeCounts: new Map(),
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminYearSubjectService,
        { provide: AdminYearSubjectRepository, useValue: mockRepo },
      ],
    }).compile();

    service = module.get<AdminYearSubjectService>(AdminYearSubjectService);
    jest.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // getYearSubjects
  // ---------------------------------------------------------------------------
  describe('getYearSubjects', () => {
    it('should return year subjects with assignment status', async () => {
      mockRepo.findAcademicYearById.mockResolvedValue(makeAcademicYear());
      mockRepo.findAllSubjects.mockResolvedValue([makeSubject()]);
      mockRepo.findYearSubjectsByAcademicYear.mockResolvedValue([
        makeYearSubject(),
      ]);

      const result = await service.getYearSubjects(1, {
        academic_year_id: 1,
      });

      expect(result.academic_year.name).toBe('2025-2026');
      expect(result.subjects).toHaveLength(1);
      expect(result.subjects[0].is_active).toBe(true);
    });

    it('should filter by academic_year_id', async () => {
      mockRepo.findAcademicYearById.mockResolvedValue(makeAcademicYear());
      mockRepo.findAllSubjects.mockResolvedValue([]);
      mockRepo.findYearSubjectsByAcademicYear.mockResolvedValue([]);

      await service.getYearSubjects(1, { academic_year_id: 1 });

      expect(mockRepo.findYearSubjectsByAcademicYear).toHaveBeenCalledWith(1);
    });

    it('should mark inactive subjects correctly', async () => {
      mockRepo.findAcademicYearById.mockResolvedValue(makeAcademicYear());
      mockRepo.findAllSubjects.mockResolvedValue([
        makeSubject({ id: 1 }),
        makeSubject({ id: 2, subject_code: 'LY', name: 'Vật lý' }),
      ]);
      mockRepo.findYearSubjectsByAcademicYear.mockResolvedValue([
        makeYearSubject({ subject_id: 1 }),
      ]);

      const result = await service.getYearSubjects(1, {
        academic_year_id: 1,
      });

      expect(result.subjects[0].is_active).toBe(true);
      expect(result.subjects[1].is_active).toBe(false);
    });

    it('should throw NotFoundException when academic year not found', async () => {
      mockRepo.findAcademicYearById.mockResolvedValue(null);

      await expect(
        service.getYearSubjects(1, { academic_year_id: 999 }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ---------------------------------------------------------------------------
  // activateYearSubject
  // ---------------------------------------------------------------------------
  describe('activateYearSubject', () => {
    it('should activate subject for academic year', async () => {
      mockRepo.findAcademicYearById.mockResolvedValue(makeAcademicYear());
      mockRepo.findYearSubjectByComposite.mockResolvedValue(null);
      mockRepo.createYearSubject.mockResolvedValue(makeYearSubject());

      const result = await service.activateYearSubject(1, {
        academic_year_id: 1,
        subject_id: 1,
      });

      expect(result.academic_year_id).toBe(1);
      expect(result.subject_id).toBe(1);
    });

    it('should throw ConflictException when already activated', async () => {
      mockRepo.findAcademicYearById.mockResolvedValue(makeAcademicYear());
      mockRepo.findYearSubjectByComposite.mockResolvedValue(makeYearSubject());

      await expect(
        service.activateYearSubject(1, {
          academic_year_id: 1,
          subject_id: 1,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException when academic year not found', async () => {
      mockRepo.findAcademicYearById.mockResolvedValue(null);

      await expect(
        service.activateYearSubject(1, {
          academic_year_id: 999,
          subject_id: 1,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ---------------------------------------------------------------------------
  // deactivateYearSubject
  // ---------------------------------------------------------------------------
  describe('deactivateYearSubject', () => {
    it('should deactivate year subject', async () => {
      mockRepo.findYearSubjectById.mockResolvedValue(makeYearSubject());
      mockRepo.countSubjectAssignmentsByYearSubject.mockResolvedValue(0);
      mockRepo.countStudentGradesByYearSubject.mockResolvedValue(0);
      mockRepo.deleteYearSubject.mockResolvedValue(undefined);

      const result = await service.deactivateYearSubject(1, 1);

      expect(result.message).toContain('hủy kích hoạt');
    });

    it('should throw NotFoundException when year subject not found', async () => {
      mockRepo.findYearSubjectById.mockResolvedValue(null);

      await expect(service.deactivateYearSubject(1, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when assignments exist', async () => {
      mockRepo.findYearSubjectById.mockResolvedValue(makeYearSubject());
      mockRepo.countSubjectAssignmentsByYearSubject.mockResolvedValue(1);

      await expect(service.deactivateYearSubject(1, 1)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw ConflictException when student grades exist', async () => {
      mockRepo.findYearSubjectById.mockResolvedValue(makeYearSubject());
      mockRepo.countSubjectAssignmentsByYearSubject.mockResolvedValue(0);
      mockRepo.countStudentGradesByYearSubject.mockResolvedValue(1);

      await expect(service.deactivateYearSubject(1, 1)).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
