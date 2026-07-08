import { Test, TestingModule } from '@nestjs/testing';
import { AdminClassService } from '../modules/admin-class/admin-class.service';
import { AdminClassRepository } from '../modules/admin-class/admin-class.repository';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { makeClassWithYear, makeAssignment } from './fixtures/admin.fixtures';

describe('AdminClassService', () => {
  let service: AdminClassService;

  const mockRepo = {
    findClassesWithFilter: jest.fn(),
    countSummaryByGradeLevel: jest.fn(),
    findClassById: jest.fn(),
    findSubjectsForClass: jest.fn(),
    findSemestersByAcademicYear: jest.fn(),
    findAssignmentsForClass: jest.fn(),
    getSemestersByYear: jest.fn(),
    upsertAssignment: jest.fn(),
    deleteAssignmentSafe: jest.fn(),
    findClassesByGradeLevel: jest.fn(),
    findActiveClassSubjects: jest.fn().mockResolvedValue(new Map([[1, true]])),
    upsertClassSubject: jest.fn().mockResolvedValue({}),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminClassService,
        { provide: AdminClassRepository, useValue: mockRepo },
      ],
    }).compile();

    service = module.get<AdminClassService>(AdminClassService);
    jest.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // getClasses
  // ---------------------------------------------------------------------------
  describe('getClasses', () => {
    it('should return paginated class list with summary', async () => {
      mockRepo.findClassesWithFilter.mockResolvedValue({
        classes: [
          {
            ...makeClassWithYear(),
            class_students: [{ id: 1 }, { id: 2 }],
          },
        ],
        total: 1,
      });
      mockRepo.countSummaryByGradeLevel.mockResolvedValue({
        total_all: 1,
        total_grade_10: 1,
        total_grade_11: 0,
        total_grade_12: 0,
      });

      const result = await service.getClasses(1, {});

      expect(result.data).toHaveLength(1);
      expect(result.data[0].student_count).toBe(2);
      expect(result.data[0].academic_year_name).toBe('2025-2026');
      expect(result.summary.total_all).toBe(1);
    });
  });

  // ---------------------------------------------------------------------------
  // getClassSubjects — new response shape (semester1/semester2)
  // ---------------------------------------------------------------------------
  describe('getClassSubjects', () => {
    const classRecord = {
      id: 1,
      name: '10A1',
      grade_level: 'GRADE_10',
      academic_year_id: 1,
      academic_year: { name: '2025-2026' },
    };

    const twoSemesters = [
      { id: 1, name: 'SEMESTER_1' },
      { id: 2, name: 'SEMESTER_2' },
    ];

    it('should return semester1 and semester2 slots per subject', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.findSubjectsForClass.mockResolvedValue([
        {
          subject: {
            id: 1,
            subject_code: 'TOAN',
            name: 'Toán',
            evaluation_type: 'SCORE',
            subject_type: 'CORE',
          },
        },
      ]);
      mockRepo.findSemestersByAcademicYear.mockResolvedValue(twoSemesters);
      mockRepo.findAssignmentsForClass.mockResolvedValue([]);

      const result = await service.getClassSubjects(1, { class_id: 1 });

      expect(result.subjects).toHaveLength(1);
      expect(result.subjects[0].semester1).toBeDefined();
      expect(result.subjects[0].semester2).toBeDefined();
      expect(result.subjects[0].semester1!.semester_id).toBe(1);
      expect(result.subjects[0].semester2!.semester_id).toBe(2);
    });

    it('should set is_active = true when subject has assignments', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.findSubjectsForClass.mockResolvedValue([
        {
          subject: {
            id: 1,
            subject_code: 'TOAN',
            name: 'Toán',
            evaluation_type: 'SCORE',
            subject_type: 'CORE',
          },
        },
      ]);
      mockRepo.findSemestersByAcademicYear.mockResolvedValue(twoSemesters);
      mockRepo.findAssignmentsForClass.mockResolvedValue([
        makeAssignment({ subject_id: 1, semester_id: 1 }),
      ]);

      const result = await service.getClassSubjects(1, { class_id: 1 });

      expect(result.subjects[0].is_active).toBe(true);
    });

    it('should set is_active = false when subject has no assignments', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.findSubjectsForClass.mockResolvedValue([
        {
          subject: {
            id: 1,
            subject_code: 'TOAN',
            name: 'Toán',
            evaluation_type: 'SCORE',
            subject_type: 'CORE',
          },
        },
      ]);
      mockRepo.findSemestersByAcademicYear.mockResolvedValue(twoSemesters);
      mockRepo.findAssignmentsForClass.mockResolvedValue([]);
      mockRepo.findActiveClassSubjects.mockResolvedValueOnce(new Map([[1, false]]));

      const result = await service.getClassSubjects(1, { class_id: 1 });

      expect(result.subjects[0].is_active).toBe(false);
    });

    it('should return ASSIGNED status with teacher info when assigned', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.findSubjectsForClass.mockResolvedValue([
        {
          subject: {
            id: 1,
            subject_code: 'TOAN',
            name: 'Toán',
            evaluation_type: 'SCORE',
            subject_type: 'CORE',
          },
        },
      ]);
      mockRepo.findSemestersByAcademicYear.mockResolvedValue(twoSemesters);
      mockRepo.findAssignmentsForClass.mockResolvedValue([
        makeAssignment({ subject_id: 1, semester_id: 1 }),
      ]);

      const result = await service.getClassSubjects(1, { class_id: 1 });

      expect(result.subjects[0].semester1!.status).toBe('ASSIGNED');
      expect(result.subjects[0].semester1!.teacher_name).toBe('Tran Thi B');
      expect(result.subjects[0].semester1!.teacher_code).toBe('GV001');
      expect(result.subjects[0].semester1!.teacher_id).toBe(1);
    });

    it('should return UNASSIGNED status when no teacher assigned for semester', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.findSubjectsForClass.mockResolvedValue([
        {
          subject: {
            id: 1,
            subject_code: 'TOAN',
            name: 'Toán',
            evaluation_type: 'SCORE',
            subject_type: 'CORE',
          },
        },
      ]);
      mockRepo.findSemestersByAcademicYear.mockResolvedValue(twoSemesters);
      mockRepo.findAssignmentsForClass.mockResolvedValue([]);

      const result = await service.getClassSubjects(1, { class_id: 1 });

      expect(result.subjects[0].semester1!.status).toBe('UNASSIGNED');
      expect(result.subjects[0].semester1!.teacher_id).toBeUndefined();
    });

    it('should handle single-semester academic year (semester2 = null)', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.findSubjectsForClass.mockResolvedValue([
        {
          subject: {
            id: 1,
            subject_code: 'TOAN',
            name: 'Toán',
            evaluation_type: 'SCORE',
            subject_type: 'CORE',
          },
        },
      ]);
      mockRepo.findSemestersByAcademicYear.mockResolvedValue([
        { id: 1, name: 'SEMESTER_1' },
      ]);
      mockRepo.findAssignmentsForClass.mockResolvedValue([]);

      const result = await service.getClassSubjects(1, { class_id: 1 });

      expect(result.subjects[0].semester1).toBeDefined();
      expect(result.subjects[0].semester2).toBeNull();
    });

    it('should throw NotFoundException when class not found', async () => {
      mockRepo.findClassById.mockResolvedValue(null);

      await expect(
        service.getClassSubjects(1, { class_id: 999 }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ---------------------------------------------------------------------------
  // saveClassSubjects
  // ---------------------------------------------------------------------------
  describe('saveClassSubjects', () => {
    const classRecord = {
      id: 1,
      name: '10A1',
      grade_level: 'GRADE_10',
      academic_year_id: 1,
      academic_year: { name: '2025-2026' },
    };

    const twoSemesters = [
      { id: 1, name: 'SEMESTER_1' },
      { id: 2, name: 'SEMESTER_2' },
    ];

    it('should save active subjects with teacher assignments', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.upsertAssignment.mockResolvedValue({ id: 10 });

      const result = await service.saveClassSubjects(1, 1, {
        academic_year_id: 1,
        subjects: [
          {
            subject_id: 1,
            is_active: true,
            semester1_teacher_id: 10,
            semester2_teacher_id: 20,
          },
        ],
      });

      expect(result.success).toBe(true);
      expect(result.saved).toBe(1);
      expect(mockRepo.upsertAssignment).toHaveBeenCalledTimes(2);
      expect(mockRepo.upsertAssignment).toHaveBeenCalledWith(
        expect.objectContaining({ semester_id: 1, teacher_id: 10 }),
      );
      expect(mockRepo.upsertAssignment).toHaveBeenCalledWith(
        expect.objectContaining({ semester_id: 2, teacher_id: 20 }),
      );
    });

    it('should delete assignments when is_active = false', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.deleteAssignmentSafe.mockResolvedValue({ deleted: true });

      const result = await service.saveClassSubjects(1, 1, {
        academic_year_id: 1,
        subjects: [
          {
            subject_id: 1,
            is_active: false,
            semester1_teacher_id: null,
            semester2_teacher_id: null,
          },
        ],
      });

      expect(result.success).toBe(true);
      expect(result.saved).toBe(1);
      expect(mockRepo.deleteAssignmentSafe).toHaveBeenCalledTimes(2);
    });

    it('should delete assignment when teacher_id is null for active subject', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.deleteAssignmentSafe.mockResolvedValue({ deleted: true });

      const result = await service.saveClassSubjects(1, 1, {
        academic_year_id: 1,
        subjects: [
          {
            subject_id: 1,
            is_active: true,
            semester1_teacher_id: null,
            semester2_teacher_id: null,
          },
        ],
      });

      expect(result.success).toBe(true);
      expect(mockRepo.deleteAssignmentSafe).toHaveBeenCalledTimes(2);
      expect(mockRepo.upsertAssignment).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when class not found', async () => {
      mockRepo.findClassById.mockResolvedValue(null);

      await expect(
        service.saveClassSubjects(1, 999, {
          academic_year_id: 1,
          subjects: [],
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when HK1 gradebook is APPROVED', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.deleteAssignmentSafe.mockResolvedValue({
        deleted: false,
        reason: 'APPROVED_GRADEBOOK',
      });

      await expect(
        service.saveClassSubjects(1, 1, {
          academic_year_id: 1,
          subjects: [
            {
              subject_id: 1,
              is_active: false,
              semester1_teacher_id: null,
              semester2_teacher_id: null,
            },
          ],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException when HK1 has grades', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.deleteAssignmentSafe.mockResolvedValue({
        deleted: false,
        reason: 'HAS_GRADES',
      });

      await expect(
        service.saveClassSubjects(1, 1, {
          academic_year_id: 1,
          subjects: [
            {
              subject_id: 1,
              is_active: false,
              semester1_teacher_id: null,
              semester2_teacher_id: null,
            },
          ],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException when HK2 gradebook is APPROVED', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.deleteAssignmentSafe
        .mockResolvedValueOnce({ deleted: true })
        .mockResolvedValueOnce({
          deleted: false,
          reason: 'APPROVED_GRADEBOOK',
        });

      await expect(
        service.saveClassSubjects(1, 1, {
          academic_year_id: 1,
          subjects: [
            {
              subject_id: 1,
              is_active: false,
              semester1_teacher_id: null,
              semester2_teacher_id: null,
            },
          ],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should return saved count correctly for multiple subjects', async () => {
      mockRepo.findClassById.mockResolvedValue(classRecord);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.upsertAssignment.mockResolvedValue({ id: 10 });
      mockRepo.deleteAssignmentSafe.mockResolvedValue({ deleted: true });

      const result = await service.saveClassSubjects(1, 1, {
        academic_year_id: 1,
        subjects: [
          {
            subject_id: 1,
            is_active: true,
            semester1_teacher_id: 10,
            semester2_teacher_id: null,
          },
          {
            subject_id: 2,
            is_active: false,
            semester1_teacher_id: null,
            semester2_teacher_id: null,
          },
        ],
      });

      expect(result.saved).toBe(2);
    });
  });

  // ---------------------------------------------------------------------------
  // applyToGrade
  // ---------------------------------------------------------------------------
  describe('applyToGrade', () => {
    const sourceClass = {
      id: 1,
      name: '10A1',
      grade_level: 'GRADE_10',
      academic_year_id: 1,
      academic_year: { name: '2025-2026' },
    };

    const twoSemesters = [
      { id: 1, name: 'SEMESTER_1' },
      { id: 2, name: 'SEMESTER_2' },
    ];

    it('should apply source class config to target classes in same grade', async () => {
      mockRepo.findClassById.mockResolvedValue(sourceClass);
      mockRepo.findAssignmentsForClass
        .mockResolvedValueOnce([
          makeAssignment({ subject_id: 1, semester_id: 1 }),
          makeAssignment({ subject_id: 1, semester_id: 2, id: 2 }),
        ])
        .mockResolvedValueOnce([]);
      mockRepo.findClassesByGradeLevel.mockResolvedValue([
        { id: 1, name: '10A1' },
        { id: 2, name: '10A2' },
      ]);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.upsertAssignment.mockResolvedValue({ id: 10 });

      const result = await service.applyToGrade(1, 1, {
        academic_year_id: 1,
      });

      expect(result.applied).toBe(1);
      expect(result.skipped).toBe(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should skip source class itself', async () => {
      mockRepo.findClassById.mockResolvedValue(sourceClass);
      mockRepo.findAssignmentsForClass.mockResolvedValue([
        makeAssignment({ subject_id: 1, semester_id: 1 }),
      ]);
      mockRepo.findClassesByGradeLevel.mockResolvedValue([
        { id: 1, name: '10A1' },
      ]);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);

      const result = await service.applyToGrade(1, 1, {
        academic_year_id: 1,
      });

      expect(result.applied).toBe(0);
      expect(result.skipped).toBe(0);
    });

    it('should skip target classes that already have assignments', async () => {
      mockRepo.findClassById.mockResolvedValue(sourceClass);
      mockRepo.findAssignmentsForClass
        .mockResolvedValueOnce([
          makeAssignment({ subject_id: 1, semester_id: 1 }),
        ])
        .mockResolvedValueOnce([
          makeAssignment({ id: 100, subject_id: 1, semester_id: 1 }),
        ]);
      mockRepo.findClassesByGradeLevel.mockResolvedValue([
        { id: 1, name: '10A1' },
        { id: 2, name: '10A2' },
      ]);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);

      const result = await service.applyToGrade(1, 1, {
        academic_year_id: 1,
      });

      expect(result.applied).toBe(0);
      expect(result.skipped).toBe(1);
    });

    it('should throw NotFoundException when source class not found', async () => {
      mockRepo.findClassById.mockResolvedValue(null);

      await expect(
        service.applyToGrade(1, 999, { academic_year_id: 1 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should collect errors when upsert fails for a target class', async () => {
      mockRepo.findClassById.mockResolvedValue(sourceClass);
      mockRepo.findAssignmentsForClass
        .mockResolvedValueOnce([
          makeAssignment({ subject_id: 1, semester_id: 1 }),
        ])
        .mockResolvedValueOnce([]);
      mockRepo.findClassesByGradeLevel.mockResolvedValue([
        { id: 1, name: '10A1' },
        { id: 2, name: '10A2' },
      ]);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.upsertAssignment.mockRejectedValue(new Error('DB error'));

      const result = await service.applyToGrade(1, 1, {
        academic_year_id: 1,
      });

      expect(result.applied).toBe(0);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain('10A2');
      expect(result.errors[0]).toContain('DB error');
    });

    it('should return correct applied/skipped counts for mixed scenarios', async () => {
      mockRepo.findClassById.mockResolvedValue(sourceClass);
      mockRepo.findAssignmentsForClass
        .mockResolvedValueOnce([
          makeAssignment({ subject_id: 1, semester_id: 1 }),
        ])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([
          makeAssignment({ id: 200, subject_id: 1, semester_id: 1 }),
        ]);
      mockRepo.findClassesByGradeLevel.mockResolvedValue([
        { id: 1, name: '10A1' },
        { id: 2, name: '10A2' },
        { id: 3, name: '10A3' },
      ]);
      mockRepo.getSemestersByYear.mockResolvedValue(twoSemesters);
      mockRepo.upsertAssignment.mockResolvedValue({ id: 30 });

      const result = await service.applyToGrade(1, 1, {
        academic_year_id: 1,
      });

      expect(result.applied).toBe(1);
      expect(result.skipped).toBe(1);
    });
  });
});
