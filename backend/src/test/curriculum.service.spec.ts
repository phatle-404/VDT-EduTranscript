import { Test, TestingModule } from '@nestjs/testing';
import { CurriculumService } from '../services';
import { CurriculumRepository } from '../repositories';
import { SemesterName } from '@prisma/client';

describe('CurriculumService', () => {
  let service: CurriculumService;

  const mockCurriculumRepository = {
    findAcademicYears: jest.fn(),
    findSemesters: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CurriculumService,
        {
          provide: CurriculumRepository,
          useValue: mockCurriculumRepository,
        },
      ],
    }).compile();

    service = module.get<CurriculumService>(CurriculumService);
    jest.clearAllMocks();
  });

  describe('getAcademicYears', () => {
    it('should return list of academic years', async () => {
      const mockData = [
        { id: 2, name: '2026-2027', start_year: 2026, end_year: 2027 },
        { id: 1, name: '2025-2026', start_year: 2025, end_year: 2026 },
      ];
      mockCurriculumRepository.findAcademicYears.mockResolvedValue(mockData);

      const result = await service.getAcademicYears();

      expect(result).toEqual(mockData);
      expect(mockCurriculumRepository.findAcademicYears).toHaveBeenCalledTimes(
        1,
      );
    });

    it('should return empty array when no academic years exist', async () => {
      mockCurriculumRepository.findAcademicYears.mockResolvedValue([]);

      const result = await service.getAcademicYears();

      expect(result).toEqual([]);
    });
  });

  describe('getSemesters', () => {
    it('should return list of semesters', async () => {
      const mockData = [
        { id: 1, name: SemesterName.SEMESTER_1 },
        { id: 2, name: SemesterName.SEMESTER_2 },
      ];
      mockCurriculumRepository.findSemesters.mockResolvedValue(mockData);

      const result = await service.getSemesters();

      expect(result).toEqual(mockData);
      expect(mockCurriculumRepository.findSemesters).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no semesters exist', async () => {
      mockCurriculumRepository.findSemesters.mockResolvedValue([]);

      const result = await service.getSemesters();

      expect(result).toEqual([]);
    });
  });
});
