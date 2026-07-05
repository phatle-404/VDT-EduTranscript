import { Test, TestingModule } from '@nestjs/testing';
import { AdminAssignmentService } from '../modules/admin-assignment/admin-assignment.service';
import { AdminAssignmentRepository } from '../modules/admin-assignment/admin-assignment.repository';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  makeAssignment,
  makeClass,
  makeSubject,
  makeTeacher,
} from './fixtures/admin.fixtures';

describe('AdminAssignmentService', () => {
  let service: AdminAssignmentService;

  const mockTx = {
    subjectAssignment: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockRepo = {
    findTeachersBySubject: jest.fn(),
    findAssignmentById: jest.fn(),
    findAssignmentByComposite: jest.fn(),
    hasStudentGrades: jest.fn(),
    findClassById: jest.fn(),
    findSubjectById: jest.fn(),
    findTeacherById: jest.fn(),
    findTeacherSubject: jest.fn(),
    createAssignment: jest.fn(),
    updateAssignment: jest.fn(),
    deleteAssignment: jest.fn(),
    transaction: jest.fn(async (fn: (tx: typeof mockTx) => Promise<unknown>) =>
      fn(mockTx),
    ),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAssignmentService,
        { provide: AdminAssignmentRepository, useValue: mockRepo },
      ],
    }).compile();

    service = module.get<AdminAssignmentService>(AdminAssignmentService);
    jest.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // getTeachersBySubject
  // ---------------------------------------------------------------------------
  describe('getTeachersBySubject', () => {
    it('should return teachers who can teach the subject at given grade_level', async () => {
      mockRepo.findTeachersBySubject.mockResolvedValue([
        {
          teacher: { id: 1, teacher_code: 'GV001', full_name: 'GV A' },
        },
      ]);

      const result = await service.getTeachersBySubject(1, {
        subject_id: 1,
        grade_level: 'GRADE_10',
      });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].teacher_code).toBe('GV001');
    });

    it('should return empty list when no teachers available', async () => {
      mockRepo.findTeachersBySubject.mockResolvedValue([]);

      const result = await service.getTeachersBySubject(1, {
        subject_id: 1,
        grade_level: 'GRADE_10',
      });

      expect(result.data).toHaveLength(0);
    });
  });

  // ---------------------------------------------------------------------------
  // createAssignment
  // ---------------------------------------------------------------------------
  describe('createAssignment', () => {
    const validDto = {
      class_id: 1,
      subject_id: 1,
      semester_id: 1,
      teacher_id: 1,
    };

    it('should create subject assignment successfully', async () => {
      mockRepo.findClassById.mockResolvedValue(makeClass());
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.findTeacherById.mockResolvedValue(makeTeacher());
      mockRepo.findTeacherSubject.mockResolvedValue({
        grade_levels: ['GRADE_10'],
      });
      mockTx.subjectAssignment.findFirst.mockResolvedValue(null);
      mockTx.subjectAssignment.create.mockResolvedValue(makeAssignment());

      const result = await service.createAssignment(1, validDto);

      expect(result.class_id).toBe(1);
      expect(result.subject_id).toBe(1);
    });

    it('should throw NotFoundException when class not found', async () => {
      mockRepo.findClassById.mockResolvedValue(null);

      await expect(service.createAssignment(1, validDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when subject not found', async () => {
      mockRepo.findClassById.mockResolvedValue(makeClass());
      mockRepo.findSubjectById.mockResolvedValue(null);

      await expect(service.createAssignment(1, validDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when teacher not found', async () => {
      mockRepo.findClassById.mockResolvedValue(makeClass());
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.findTeacherById.mockResolvedValue(null);

      await expect(service.createAssignment(1, validDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when teacher not assigned to subject', async () => {
      mockRepo.findClassById.mockResolvedValue(makeClass());
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.findTeacherById.mockResolvedValue(makeTeacher());
      mockRepo.findTeacherSubject.mockResolvedValue(null);

      await expect(service.createAssignment(1, validDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw ConflictException when assignment already exists', async () => {
      mockRepo.findClassById.mockResolvedValue(makeClass());
      mockRepo.findSubjectById.mockResolvedValue(makeSubject());
      mockRepo.findTeacherById.mockResolvedValue(makeTeacher());
      mockRepo.findTeacherSubject.mockResolvedValue({
        grade_levels: ['GRADE_10'],
      });
      mockTx.subjectAssignment.findFirst.mockResolvedValue(makeAssignment());

      await expect(service.createAssignment(1, validDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // updateAssignment
  // ---------------------------------------------------------------------------
  describe('updateAssignment', () => {
    it('should update teacher assignment', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(makeAssignment());
      mockRepo.findTeacherById.mockResolvedValue(makeTeacher({ id: 2 }));
      mockRepo.findTeacherSubject.mockResolvedValue({
        grade_levels: ['GRADE_10'],
      });
      mockRepo.updateAssignment.mockResolvedValue(
        makeAssignment({ teacher_id: 2 }),
      );

      const result = await service.updateAssignment(1, 1, { teacher_id: 2 });

      expect(result.teacher_id).toBe(2);
    });

    it('should throw NotFoundException when assignment not found', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(null);

      await expect(
        service.updateAssignment(1, 999, { teacher_id: 2 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when new teacher not found', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(makeAssignment());
      mockRepo.findTeacherById.mockResolvedValue(null);

      await expect(
        service.updateAssignment(1, 1, { teacher_id: 999 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when gradebook is APPROVED', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(
        makeAssignment({ gradebooks: [{ status: 'APPROVED' }] }),
      );

      await expect(
        service.updateAssignment(1, 1, { teacher_id: 2 }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException when teacher not assigned to subject', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(makeAssignment());
      mockRepo.findTeacherById.mockResolvedValue(makeTeacher({ id: 2 }));
      mockRepo.findTeacherSubject.mockResolvedValue(null);

      await expect(
        service.updateAssignment(1, 1, { teacher_id: 2 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ---------------------------------------------------------------------------
  // deleteAssignment
  // ---------------------------------------------------------------------------
  describe('deleteAssignment', () => {
    it('should delete assignment and return success message', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(makeAssignment());
      mockRepo.hasStudentGrades.mockResolvedValue(false);
      mockRepo.deleteAssignment.mockResolvedValue(undefined);

      const result = await service.deleteAssignment(1, 1);

      expect(result.message).toContain('xóa');
    });

    it('should throw NotFoundException when assignment not found', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(null);

      await expect(service.deleteAssignment(1, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when assignment has student grades', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(makeAssignment());
      mockRepo.hasStudentGrades.mockResolvedValue(true);

      await expect(service.deleteAssignment(1, 1)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw ConflictException when gradebook is APPROVED', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(
        makeAssignment({ gradebooks: [{ status: 'APPROVED' }] }),
      );
      mockRepo.hasStudentGrades.mockResolvedValue(false);

      await expect(service.deleteAssignment(1, 1)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw ConflictException when gradebook is PENDING', async () => {
      mockRepo.findAssignmentById.mockResolvedValue(
        makeAssignment({ gradebooks: [{ status: 'PENDING' }] }),
      );
      mockRepo.hasStudentGrades.mockResolvedValue(false);

      await expect(service.deleteAssignment(1, 1)).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
