import { Test, TestingModule } from '@nestjs/testing';
import { GradebookService, MediaService } from '../services';
import { GradebookRepository } from '../repositories';
import { TeacherHelper } from '../common/helpers/teacher.helper';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { SemesterName, GradebookStatus, EvaluationType } from '@prisma/client';
import {
  buildGradebookExcelTemplate,
  parseGradebookExcelBuffer,
} from '../common/utils/gradebook-excel.util';

jest.mock('../common/utils/gradebook-excel.util', () => ({
  buildGradebookExcelTemplate: jest.fn(),
  parseGradebookExcelBuffer: jest.fn(),
}));

describe('GradebookService', () => {
  let service: GradebookService;

  const mockGradebookRepository = {
    findActiveClassesByTeacher: jest.fn(),
    findSubjectAssignments: jest.fn(),
    findAssignmentById: jest.fn(),
    upsertGradebook: jest.fn(),
    findActiveStudentIdsByClassId: jest.fn(),
    findStudentGradeIdsByGradebookId: jest.fn(),
    createEmptyStudentGrades: jest.fn(),
    findStudentsWithGrades: jest.fn(),
    findAssignmentsForExport: jest.fn(),
    findStudentsWithGradesForExport: jest.fn(),
    findGradebookByAssignmentId: jest.fn(),
    updateGradebookStatus: jest.fn(),
    findStudentsByIds: jest.fn(),
    prisma: {
      $transaction: jest.fn(),
    },
    resetFrequentScoreSequence: jest.fn(),
    findActiveStudentIdsByClassIdTx: jest.fn(),
    findStudentGradeMapByGradebookIdTx: jest.fn(),
    createStudentGradesTx: jest.fn(),
    updateStudentGradeTx: jest.fn(),
    upsertFrequentScoreTx: jest.fn(),
    deleteExcessFrequentScoresTx: jest.fn(),
  };

  const mockTeacherHelper = {
    resolveActiveTeacher: jest.fn(),
  };

  const mockMediaService = {
    uploadFile: jest.fn(),
    deleteFile: jest.fn(),
    getPublicId: jest.fn(),
  };

  const mockTeacher = {
    id: 1,
    full_name: 'Nguyễn Văn A',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GradebookService,
        {
          provide: GradebookRepository,
          useValue: mockGradebookRepository,
        },
        {
          provide: TeacherHelper,
          useValue: mockTeacherHelper,
        },
        {
          provide: MediaService,
          useValue: mockMediaService,
        },
      ],
    }).compile();

    service = module.get<GradebookService>(GradebookService);
    mockGradebookRepository.prisma.$transaction.mockImplementation(
      (cb: (tx: unknown) => Promise<any>) => cb(mockGradebookRepository),
    );
    jest.clearAllMocks();
  });

  describe('getMyClasses', () => {
    it('should return classes for valid teacher', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findActiveClassesByTeacher.mockResolvedValue([
        { class: { id: 1, name: '12A1', grade_level: 'GRADE_12' } },
        { class: { id: 2, name: '12A2', grade_level: 'GRADE_12' } },
      ]);

      const result = await service.getMyClasses(1, {
        academic_year: '2025-2026',
      });

      expect(result.classes).toHaveLength(2);
      expect(result.classes[0]).toEqual({
        id: 1,
        name: '12A1',
        grade_level: 'GRADE_12',
      });
      expect(
        mockGradebookRepository.findActiveClassesByTeacher,
      ).toHaveBeenCalledWith(1, '2025-2026', undefined);
    });

    it('should filter by semester', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findActiveClassesByTeacher.mockResolvedValue([
        { class: { id: 1, name: '12A1', grade_level: 'GRADE_12' } },
      ]);

      await service.getMyClasses(1, {
        academic_year: '2025-2026',
        semester: SemesterName.SEMESTER_1,
      });

      expect(
        mockGradebookRepository.findActiveClassesByTeacher,
      ).toHaveBeenCalledWith(1, '2025-2026', SemesterName.SEMESTER_1);
    });

    it('should return empty classes array', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findActiveClassesByTeacher.mockResolvedValue([]);

      const result = await service.getMyClasses(1, {
        academic_year: '2025-2026',
      });

      expect(result.classes).toEqual([]);
    });

    it('should throw NotFoundException when teacher not found', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockRejectedValue(
        new NotFoundException('Không tìm thấy hồ sơ giáo viên'),
      );

      await expect(
        service.getMyClasses(999, { academic_year: '2025-2026' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when teacher is inactive', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockRejectedValue(
        new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá'),
      );

      await expect(
        service.getMyClasses(1, { academic_year: '2025-2026' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getSubjectAssignments', () => {
    const mockAssignment = {
      id: 10,
      subject: {
        id: 1,
        name: 'Toán',
        evaluation_type: EvaluationType.SCORE,
        frequent_score_count: 4,
      },
      class: { id: 1, name: '12A1', grade_level: 'GRADE_12' },
      semester: {
        id: 1,
        name: SemesterName.SEMESTER_1,
        academic_year: { id: 1, name: '2025-2026' },
      },
    };

    it('should return assignments for valid teacher', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findSubjectAssignments.mockResolvedValue([
        mockAssignment,
      ]);

      const result = await service.getSubjectAssignments(1, {
        academic_year: '2025-2026',
      });

      expect(result.assignments).toHaveLength(1);
      expect(result.assignments[0].id).toBe(10);
      expect(result.assignments[0].subject.name).toBe('Toán');
    });

    it('should filter by semester and class_id', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findSubjectAssignments.mockResolvedValue([
        mockAssignment,
      ]);

      await service.getSubjectAssignments(1, {
        academic_year: '2025-2026',
        semester: SemesterName.SEMESTER_1,
        class_id: 1,
      });

      expect(
        mockGradebookRepository.findSubjectAssignments,
      ).toHaveBeenCalledWith(1, '2025-2026', SemesterName.SEMESTER_1, 1);
    });

    it('should return empty assignments array', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findSubjectAssignments.mockResolvedValue([]);

      const result = await service.getSubjectAssignments(1, {
        academic_year: '2025-2026',
      });

      expect(result.assignments).toEqual([]);
    });

    it('should throw NotFoundException when teacher not found', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockRejectedValue(
        new NotFoundException('Không tìm thấy hồ sơ giáo viên'),
      );

      await expect(
        service.getSubjectAssignments(999, { academic_year: '2025-2026' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getGradebookData', () => {
    const mockAssignment = {
      id: 10,
      teacher_id: 1,
      class_id: 1,
      subject: {
        id: 1,
        name: 'Toán',
        evaluation_type: EvaluationType.SCORE,
        frequent_score_count: 4,
      },
      class: { name: '12A1' },
      semester: {
        name: SemesterName.SEMESTER_1,
        academic_year: { name: '2025-2026' },
      },
    };

    const mockGradebook = { id: 100, status: GradebookStatus.DRAFT };

    const mockStudents = [
      {
        student_id: 1,
        student_code: 'HS-001',
        full_name: 'Trần Văn B',
        frequent_scores: [8, 9, null, null],
        score_midterm: 8.5,
        score_final: 9,
        average_score: 8.6,
        remark: null,
      },
    ];

    it('should return paginated gradebook data', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue([
        1, 2, 3,
      ]);
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        [1, 2, 3],
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue(
        mockStudents,
      );

      const result = await service.getGradebookData(1, 10, {
        page_no: 1,
        page_size: 20,
      });

      expect(result.assignment_id).toBe(10);
      expect(result.subject.name).toBe('Toán');
      expect(result.class_name).toBe('12A1');
      expect(result.semester_name).toBe(SemesterName.SEMESTER_1);
      expect(result.academic_year_name).toBe('2025-2026');
      expect(result.status).toBe(GradebookStatus.DRAFT);
      expect(result.page_no).toBe(1);
      expect(result.page_size).toBe(20);
      expect(result.total).toBe(3);
      expect(result.students).toEqual(mockStudents);
    });

    it('should auto-create gradebook via upsert when first accessed', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue([
        1,
      ]);
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        [],
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue([]);

      await service.getGradebookData(1, 10, {});

      expect(mockGradebookRepository.upsertGradebook).toHaveBeenCalledWith(10);
    });

    it('should sync missing student grades', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue([
        1, 2, 3,
      ]);
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        [1],
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue([]);

      await service.getGradebookData(1, 10, {});

      expect(
        mockGradebookRepository.createEmptyStudentGrades,
      ).toHaveBeenCalledWith(100, [2, 3]);
    });

    it('should not call createEmptyGrades when no missing students', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue([
        1, 2,
      ]);
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        [1, 2],
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue([]);

      await service.getGradebookData(1, 10, {});

      expect(
        mockGradebookRepository.createEmptyStudentGrades,
      ).not.toHaveBeenCalled();
    });

    it('should use default pagination (page_no=1, page_size=20)', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue([
        1,
      ]);
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        [],
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue([]);

      const result = await service.getGradebookData(1, 10, {});

      expect(result.page_no).toBe(1);
      expect(result.page_size).toBe(20);
    });

    it('should calculate correct total_pages', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue(
        new Array(25).fill(0).map((_, i) => i + 1),
      );
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        new Array(25).fill(0).map((_, i) => i + 1),
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue([]);

      const result = await service.getGradebookData(1, 10, {
        page_no: 1,
        page_size: 10,
      });

      expect(result.total).toBe(25);
      expect(result.total_pages).toBe(3);
    });

    it('should set total_pages=1 when total=0', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue(
        [],
      );
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        [],
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue([]);

      const result = await service.getGradebookData(1, 10, {});

      expect(result.total).toBe(0);
      expect(result.total_pages).toBe(1);
    });

    it('should throw NotFoundException when assignment not found', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(null);

      await expect(service.getGradebookData(1, 999, {})).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException when teacher does not own assignment', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue({
        ...mockAssignment,
        teacher_id: 99,
      });
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);

      await expect(service.getGradebookData(1, 10, {})).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw BadRequestException when page_no exceeds total pages', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue([
        1, 2, 3,
      ]);
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        [1, 2, 3],
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue([]);

      await expect(
        service.getGradebookData(1, 10, { page_no: 10, page_size: 20 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should pass correct params to findStudentsWithGrades', async () => {
      mockGradebookRepository.findAssignmentById.mockResolvedValue(
        mockAssignment,
      );
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.upsertGradebook.mockResolvedValue(mockGradebook);
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue(
        new Array(15).fill(0).map((_, i) => i + 1),
      );
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        new Array(15).fill(0).map((_, i) => i + 1),
      );
      mockGradebookRepository.findStudentsWithGrades.mockResolvedValue([]);

      await service.getGradebookData(1, 10, { page_no: 2, page_size: 10 });

      expect(
        mockGradebookRepository.findStudentsWithGrades,
      ).toHaveBeenCalledWith(1, 100, 4, 2, 10);
    });
  });

  describe('exportGradebook', () => {
    const mockQuery = {
      academic_year: '2025-2026',
      semester: SemesterName.SEMESTER_1,
      subject_id: 1,
    };

    it('should throw NotFoundException when no assignments are found', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findAssignmentsForExport.mockResolvedValue([]);

      await expect(service.exportGradebook(1, mockQuery)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return a buffer when export is successful', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findAssignmentsForExport.mockResolvedValue([
        {
          id: 10,
          class: { id: 1, name: '12A1' },
          subject: {
            name: 'Toán',
            evaluation_type: EvaluationType.SCORE,
            frequent_score_count: 4,
          },
        },
      ]);
      mockGradebookRepository.upsertGradebook.mockResolvedValue({ id: 100 });
      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue([
        1,
      ]);
      mockGradebookRepository.findStudentGradeIdsByGradebookId.mockResolvedValue(
        [1],
      );
      mockGradebookRepository.findStudentsWithGradesForExport.mockResolvedValue(
        [
          {
            student_code: 'HS-001',
            full_name: 'Trần Văn B',
            frequent_scores: [8, 9, null, null],
            score_midterm: 8,
            score_final: 9,
            average_score: 8.5,
            remark: null,
          },
        ],
      );
      (buildGradebookExcelTemplate as jest.Mock).mockResolvedValue(
        Buffer.from('mock-excel-buffer'),
      );

      const result = await service.exportGradebook(1, mockQuery);
      expect(result).toEqual(Buffer.from('mock-excel-buffer'));
      expect(buildGradebookExcelTemplate).toHaveBeenCalled();
    });
  });

  describe('importGradebook', () => {
    const mockQuery = {
      academic_year: '2025-2026',
      semester: SemesterName.SEMESTER_1,
      subject_id: 1,
    };

    it('should throw NotFoundException when no assignments are found', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findAssignmentsForExport.mockResolvedValue([]);

      await expect(
        service.importGradebook(1, Buffer.from(''), mockQuery),
      ).rejects.toThrow(NotFoundException);
    });

    it('should fail if student gradebook status is not DRAFT or REJECTED', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findAssignmentsForExport.mockResolvedValue([
        {
          id: 10,
          class: { id: 1, name: '12A1' },
          subject: {
            name: 'Toán',
            evaluation_type: EvaluationType.SCORE,
            frequent_score_count: 4,
          },
        },
      ]);
      mockGradebookRepository.upsertGradebook.mockResolvedValue({
        id: 100,
        status: GradebookStatus.PENDING,
      });

      (parseGradebookExcelBuffer as jest.Mock).mockResolvedValue([
        {
          className: '12A1',
          rows: [],
        },
      ]);

      const result = await service.importGradebook(
        1,
        Buffer.from(''),
        mockQuery,
      );
      expect(result.success).toBe(false);
      expect(result.data.processed_sheets[0].errors[0]).toContain(
        'đã gửi duyệt hoặc phê duyệt',
      );
    });

    it('should successfully import grades', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockGradebookRepository.findAssignmentsForExport.mockResolvedValue([
        {
          id: 10,
          class: { id: 1, name: '12A1' },
          subject: {
            name: 'Toán',
            evaluation_type: EvaluationType.SCORE,
            frequent_score_count: 4,
          },
        },
      ]);
      mockGradebookRepository.upsertGradebook.mockResolvedValue({
        id: 100,
        status: GradebookStatus.DRAFT,
      });

      (parseGradebookExcelBuffer as jest.Mock).mockResolvedValue([
        {
          className: '12A1',
          rows: [
            {
              rowIndex: 5,
              studentCode: 'HS-001',
              fullName: 'Trần Văn B',
              data: {
                frequent_scores: [8, 9, null, null],
                score_midterm: 8,
                score_final: 9,
                remark: null,
              },
            },
          ],
        },
      ]);

      mockGradebookRepository.findActiveStudentIdsByClassId.mockResolvedValue([
        1,
      ]);
      mockGradebookRepository.findStudentsByIds.mockResolvedValue([
        { id: 1, student_code: 'HS-001' },
      ]);
      mockGradebookRepository.findActiveStudentIdsByClassIdTx.mockResolvedValue(
        [1],
      );
      mockGradebookRepository.findStudentGradeMapByGradebookIdTx.mockResolvedValue(
        new Map([[1, 1000]]),
      );

      const result = await service.importGradebook(
        1,
        Buffer.from(''),
        mockQuery,
      );
      expect(result.success).toBe(true);
      expect(result.message).toContain('Nhập điểm thành công');
    });
  });

  describe('saveGradebookData', () => {
    it('should save grades successfully', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({ id: 1 });
      mockGradebookRepository.findAssignmentById.mockResolvedValue({
        id: 10,
        teacher_id: 1,
        class_id: 2,
        subject: {
          evaluation_type: EvaluationType.SCORE,
          frequent_score_count: 3,
        },
        semester: { name: SemesterName.SEMESTER_1, end_date: null },
      });
      mockGradebookRepository.upsertGradebook.mockResolvedValue({
        id: 100,
        status: GradebookStatus.DRAFT,
      });

      mockGradebookRepository.findStudentGradeMapByGradebookIdTx.mockResolvedValue(
        new Map([[5, 1000]]),
      );

      const mockBody = {
        students: [
          {
            student_id: 5,
            frequent_scores: [8, 9, 7],
            score_midterm: 8,
            score_final: 9,
            remark: 'Tốt',
          },
        ],
      };

      const result = await service.saveGradebookData(1, 10, mockBody);
      expect(result.success).toBe(true);
      expect(result.message).toBe('Lưu điểm thành công');
    });

    it('should throw ForbiddenException if assignment not owned by teacher', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({ id: 1 });
      mockGradebookRepository.findAssignmentById.mockResolvedValue({
        id: 10,
        teacher_id: 2,
      });

      await expect(
        service.saveGradebookData(1, 10, { students: [] }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException if gradebook is locked (PENDING/APPROVED)', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({ id: 1 });
      mockGradebookRepository.findAssignmentById.mockResolvedValue({
        id: 10,
        teacher_id: 1,
        semester: {},
      });
      mockGradebookRepository.upsertGradebook.mockResolvedValue({
        id: 100,
        status: GradebookStatus.PENDING,
      });

      await expect(
        service.saveGradebookData(1, 10, { students: [] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if deadline is passed', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({ id: 1 });
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      mockGradebookRepository.findAssignmentById.mockResolvedValue({
        id: 10,
        teacher_id: 1,
        semester: { end_date: pastDate },
      });
      mockGradebookRepository.upsertGradebook.mockResolvedValue({
        id: 100,
        status: GradebookStatus.DRAFT,
      });

      await expect(
        service.saveGradebookData(1, 10, { students: [] }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('submitGradebook', () => {
    it('should submit successfully when within window', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({ id: 1 });
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 5); // 5 days from now (within 10 days window)

      mockGradebookRepository.findAssignmentById.mockResolvedValue({
        id: 10,
        teacher_id: 1,
        semester: { id: 1, end_date: futureDate },
        class: { id: 1 },
        subject: { id: 1, evaluation_type: 'SCORE', frequent_score_count: 3 },
      });
      mockGradebookRepository.findStudentsWithGradesForExport.mockResolvedValue(
        [],
      );
      mockGradebookRepository.upsertGradebook.mockResolvedValue({
        id: 100,
        status: GradebookStatus.DRAFT,
      });
      mockGradebookRepository.updateGradebookStatus.mockResolvedValue({
        id: 100,
        status: GradebookStatus.PENDING,
      });

      const result = await service.submitGradebook(1, 10);
      expect(result.success).toBe(true);
      expect(result.message).toBe('Nộp điểm thành công');
    });

    it('should throw BadRequestException if not in submit window', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({ id: 1 });
      const farFutureDate = new Date();
      farFutureDate.setDate(farFutureDate.getDate() + 15); // 15 days (outside 10 days window)

      mockGradebookRepository.findAssignmentById.mockResolvedValue({
        id: 10,
        teacher_id: 1,
        semester: { id: 1, end_date: farFutureDate },
        class: { id: 1 },
        subject: { id: 1, evaluation_type: 'SCORE', frequent_score_count: 3 },
      });
      mockGradebookRepository.upsertGradebook.mockResolvedValue({
        id: 100,
        status: GradebookStatus.DRAFT,
      });

      await expect(service.submitGradebook(1, 10)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
