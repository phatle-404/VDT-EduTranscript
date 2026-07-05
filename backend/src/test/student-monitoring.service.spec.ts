import { Test, TestingModule } from '@nestjs/testing';
import { StudentMonitoringService } from '../modules/student-monitoring/student-monitoring.service';
import { StudentMonitoringRepository } from '../modules/student-monitoring/student-monitoring.repository';
import { TeacherContextService } from '../modules/teacher-book/teacher-context.service';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  SemesterName,
  AcademicRank,
  EvaluationType,
  RemarkResult,
  DisputeStatus,
  Gender,
} from '@prisma/client';

describe('StudentMonitoringService', () => {
  let service: StudentMonitoringService;

  const mockRepo = {
    findSubjectAssignmentsByClassAndYear: jest.fn(),
    findMonitoringData: jest.fn(),
    findSemesterByNameAndYear: jest.fn(),
    findActiveStudentInClass: jest.fn(),
    findStudentTermDetail: jest.fn(),
    findStudentTermSummaryByClass: jest.fn(),
    findStudentGradeWithSemester: jest.fn(),
    findDisputeByGradeId: jest.fn(),
    findDisputeById: jest.fn(),
    createDispute: jest.fn(),
    updateDispute: jest.fn(),
    upsertTermVerification: jest.fn(),
    verifyTerm: jest.fn(),
    findStudentGradesForYear: jest.fn(),
    findSubjectAssignmentsByClassAndSemesterWithSubject: jest.fn(),
    findGradebookBySubjectAssignment: jest.fn(),
    findActiveStudentsWithGrades: jest.fn(),
  };

  const mockTeacherContextService = {
    resolve: jest.fn(),
    teacherHelper: {
      resolveActiveTeacher: jest.fn(),
    },
  };

  const mockTeacher = {
    id: 1,
    full_name: 'GV Chủ nhiệm',
  };

  const mockAssignment = {
    class: {
      id: 10,
      name: '10A1',
      academic_year: { id: 100, name: '2025-2026' },
    },
    teacher_id: 1,
  };

  const makeSubjectAssignment = (
    code: string,
    name: string,
    evalType: EvaluationType = EvaluationType.SCORE,
    freqCount = 4,
  ) => ({
    subject: {
      subject_code: code,
      name,
      evaluation_type: evalType,
      frequent_score_count: freqCount,
    },
  });

  const makeStudentData = (
    studentId: number,
    code: string,
    name: string,
    grades: {
      subjectCode: string;
      semester: SemesterName;
      avg: number | null;
      remark?: RemarkResult | null;
    }[],
  ) => ({
    id: studentId,
    student_code: code,
    full_name: name,
    gender: Gender.MALE,
    term_summaries: [
      {
        semester: { name: SemesterName.SEMESTER_1 },
        is_verified: true,
      },
      {
        semester: { name: SemesterName.SEMESTER_2 },
        is_verified: true,
      },
    ],
    year_summaries: [],
    student_grades: grades.map((g) => ({
      gradebook: {
        subject_assignment: {
          subject: { subject_code: g.subjectCode },
          semester: { name: g.semester },
        },
      },
      average_score: g.avg,
      remark_result: g.remark ?? null,
    })),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StudentMonitoringService,
        {
          provide: StudentMonitoringRepository,
          useValue: mockRepo,
        },
        {
          provide: TeacherContextService,
          useValue: mockTeacherContextService,
        },
      ],
    }).compile();

    service = module.get<StudentMonitoringService>(StudentMonitoringService);
    jest.clearAllMocks();

    mockTeacherContextService.resolve.mockResolvedValue({
      teacher: mockTeacher,
      assignment: mockAssignment,
      classId: 10,
    });
  });

  // ─── getMonitoringGrid ────────────────────────────────────────

  describe('getMonitoringGrid', () => {
    it('should return paginated student list', async () => {
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue([
        makeSubjectAssignment('TOAN', 'Toán'),
        makeSubjectAssignment('VAN', 'Ngữ văn'),
      ]);
      mockRepo.findMonitoringData.mockResolvedValue([
        makeStudentData(1, 'HS001', 'Nguyễn A', [
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_1, avg: 8.5 },
          { subjectCode: 'VAN', semester: SemesterName.SEMESTER_1, avg: 7.5 },
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_2, avg: 9.0 },
          { subjectCode: 'VAN', semester: SemesterName.SEMESTER_2, avg: 8.0 },
        ]),
      ]);

      const result = await service.getMonitoringGrid(1, {
        page_no: 1,
        page_size: 10,
      });

      expect(result.students).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.class_name).toBe('10A1');
    });

    it('should filter tab EXCELLENT correctly', async () => {
      const subjects = Array.from({ length: 8 }, (_, i) =>
        makeSubjectAssignment(`MH${i}`, `Môn ${i}`),
      );
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue(subjects);

      const makeExcellentGrades = (avg: number) =>
        subjects.flatMap((s) => [
          {
            subjectCode: s.subject.subject_code,
            semester: SemesterName.SEMESTER_1,
            avg,
          },
          {
            subjectCode: s.subject.subject_code,
            semester: SemesterName.SEMESTER_2,
            avg,
          },
        ]);

      mockRepo.findMonitoringData.mockResolvedValue([
        makeStudentData(1, 'HS001', 'Giỏi', makeExcellentGrades(9.5)),
        makeStudentData(2, 'HS002', 'Trung bình', makeExcellentGrades(5.5)),
      ]);

      const result = await service.getMonitoringGrid(1, {
        tab: AcademicRank.EXCELLENT,
      });

      expect(result.students).toHaveLength(1);
      expect(result.students[0].full_name).toBe('Giỏi');
    });

    it('should filter tab INCOMPLETE correctly', async () => {
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue([
        makeSubjectAssignment('TOAN', 'Toán'),
        makeSubjectAssignment('VAN', 'Ngữ văn'),
      ]);
      mockRepo.findMonitoringData.mockResolvedValue([
        makeStudentData(1, 'HS001', 'Thiếu điểm', [
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_1, avg: 8.0 },
        ]),
        makeStudentData(2, 'HS002', 'Đầy đủ', [
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_1, avg: 8.0 },
          { subjectCode: 'VAN', semester: SemesterName.SEMESTER_1, avg: 7.0 },
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_2, avg: 8.5 },
          { subjectCode: 'VAN', semester: SemesterName.SEMESTER_2, avg: 7.5 },
        ]),
      ]);

      const result = await service.getMonitoringGrid(1, {
        tab: 'INCOMPLETE',
      });

      expect(result.students).toHaveLength(1);
      expect(result.students[0].full_name).toBe('Thiếu điểm');
      expect(result.tab_counts.incomplete).toBe(1);
    });

    it('should use semester_1 rank when term=SEMESTER_1', async () => {
      const subjects = Array.from({ length: 8 }, (_, i) =>
        makeSubjectAssignment(`MH${i}`, `Môn ${i}`),
      );
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue(subjects);

      const excellentHk1 = subjects.flatMap((s) => [
        {
          subjectCode: s.subject.subject_code,
          semester: SemesterName.SEMESTER_1,
          avg: 9.5,
        },
        {
          subjectCode: s.subject.subject_code,
          semester: SemesterName.SEMESTER_2,
          avg: 4.0,
        },
      ]);

      mockRepo.findMonitoringData.mockResolvedValue([
        makeStudentData(1, 'HS001', 'HK1 Xuất sắc HK2 Kém', excellentHk1),
      ]);

      const result = await service.getMonitoringGrid(1, {
        tab: AcademicRank.EXCELLENT,
        term: 'SEMESTER_1',
      });

      expect(result.students).toHaveLength(1);
      expect(result.tab_counts.excellent).toBe(1);
    });

    it('should NOT count incomplete student in FAIL tab', async () => {
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue([
        makeSubjectAssignment('TOAN', 'Toán'),
      ]);
      mockRepo.findMonitoringData.mockResolvedValue([
        {
          id: 1,
          student_code: 'HS001',
          full_name: 'Thiếu verify',
          gender: Gender.MALE,
          term_summaries: [
            { semester: { name: SemesterName.SEMESTER_1 }, is_verified: false },
            { semester: { name: SemesterName.SEMESTER_2 }, is_verified: false },
          ],
          year_summaries: [],
          student_grades: [
            {
              gradebook: {
                subject_assignment: {
                  subject: { subject_code: 'TOAN' },
                  semester: { name: SemesterName.SEMESTER_1 },
                },
              },
              average_score: 4.0,
              remark_result: null,
            },
            {
              gradebook: {
                subject_assignment: {
                  subject: { subject_code: 'TOAN' },
                  semester: { name: SemesterName.SEMESTER_2 },
                },
              },
              average_score: 4.0,
              remark_result: null,
            },
          ],
        },
      ]);

      const result = await service.getMonitoringGrid(1, {
        tab: AcademicRank.FAIL,
      });

      expect(result.students).toHaveLength(0);
      expect(result.tab_counts.fail).toBe(0);
      expect(result.tab_counts.incomplete).toBe(1);
    });

    it('should sort by GPA desc when sort_by=gpa', async () => {
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue([
        makeSubjectAssignment('TOAN', 'Toán'),
      ]);
      mockRepo.findMonitoringData.mockResolvedValue([
        makeStudentData(1, 'HS001', 'Trung bình', [
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_1, avg: 5.0 },
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_2, avg: 5.0 },
        ]),
        makeStudentData(2, 'HS002', 'Giỏi', [
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_1, avg: 9.0 },
          { subjectCode: 'TOAN', semester: SemesterName.SEMESTER_2, avg: 9.0 },
        ]),
      ]);

      const result = await service.getMonitoringGrid(1, {
        sort_by: 'gpa',
        sort_dir: 'desc',
      });

      expect(result.students[0].full_name).toBe('Giỏi');
      expect(result.students[1].full_name).toBe('Trung bình');
    });
  });

  // ─── getStudentTermDetail ─────────────────────────────────────

  describe('getStudentTermDetail', () => {
    it('should return student term detail', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue({
        id: 1,
        name: SemesterName.SEMESTER_1,
      });
      mockRepo.findActiveStudentInClass.mockResolvedValue({
        student: { student_code: 'HS001', full_name: 'Nguyễn A' },
      });
      mockRepo.findStudentTermDetail.mockResolvedValue([]);
      mockRepo.findStudentTermSummaryByClass.mockResolvedValue({
        is_verified: false,
      });

      const result = await service.getStudentTermDetail(
        1,
        1,
        SemesterName.SEMESTER_1,
      );

      expect(result.student_id).toBe(1);
      expect(result.is_verified).toBe(false);
    });

    it('should throw NotFoundException when semester not found', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue(null);

      await expect(
        service.getStudentTermDetail(1, 1, SemesterName.SEMESTER_1),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when student not in class', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue({
        id: 1,
        name: SemesterName.SEMESTER_1,
      });
      mockRepo.findActiveStudentInClass.mockResolvedValue(null);

      await expect(
        service.getStudentTermDetail(1, 999, SemesterName.SEMESTER_1),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should return empty subjects when student has no grades', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue({
        id: 1,
        name: SemesterName.SEMESTER_1,
      });
      mockRepo.findActiveStudentInClass.mockResolvedValue({
        student: { student_code: 'HS001', full_name: 'Nguyễn A' },
      });
      mockRepo.findStudentTermDetail.mockResolvedValue([]);
      mockRepo.findStudentTermSummaryByClass.mockResolvedValue(null);

      const result = await service.getStudentTermDetail(
        1,
        1,
        SemesterName.SEMESTER_1,
      );

      expect(result.subjects).toHaveLength(0);
      expect(result.is_verified).toBe(false);
    });
  });

  // ─── createDispute ────────────────────────────────────────────

  describe('createDispute', () => {
    const mockStudentGrade = {
      id: 50,
      student_id: 1,
      gradebook: {
        subject_assignment: {
          class_id: 10,
          semester: { id: 1 },
        },
      },
    };

    it('should create dispute successfully', async () => {
      mockRepo.findStudentGradeWithSemester.mockResolvedValue(mockStudentGrade);
      mockRepo.findActiveStudentInClass.mockResolvedValue({ student: {} });
      mockRepo.findStudentTermSummaryByClass.mockResolvedValue({
        is_verified: false,
      });
      mockRepo.findDisputeByGradeId.mockResolvedValue(null);
      mockRepo.createDispute.mockResolvedValue({});

      const result = await service.createDispute(1, {
        student_grade_id: 50,
        reason: 'Sai điểm',
      });

      expect(result.success).toBe(true);
      expect(mockRepo.createDispute).toHaveBeenCalledWith(50, 'Sai điểm');
    });

    it('should throw NotFoundException when grade not found', async () => {
      mockRepo.findStudentGradeWithSemester.mockResolvedValue(null);

      await expect(
        service.createDispute(1, { student_grade_id: 999, reason: 'test' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when grade not in class', async () => {
      mockRepo.findStudentGradeWithSemester.mockResolvedValue({
        ...mockStudentGrade,
        gradebook: {
          subject_assignment: { class_id: 999, semester: { id: 1 } },
        },
      });

      await expect(
        service.createDispute(1, { student_grade_id: 50, reason: 'test' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when dispute already exists', async () => {
      mockRepo.findStudentGradeWithSemester.mockResolvedValue(mockStudentGrade);
      mockRepo.findActiveStudentInClass.mockResolvedValue({ student: {} });
      mockRepo.findStudentTermSummaryByClass.mockResolvedValue({
        is_verified: false,
      });
      mockRepo.findDisputeByGradeId.mockResolvedValue({ id: 1 });

      await expect(
        service.createDispute(1, { student_grade_id: 50, reason: 'test' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException when term already verified', async () => {
      mockRepo.findStudentGradeWithSemester.mockResolvedValue(mockStudentGrade);
      mockRepo.findActiveStudentInClass.mockResolvedValue({ student: {} });
      mockRepo.findStudentTermSummaryByClass.mockResolvedValue({
        is_verified: true,
      });

      await expect(
        service.createDispute(1, { student_grade_id: 50, reason: 'test' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ─── respondToDispute ─────────────────────────────────────────

  describe('respondToDispute', () => {
    const mockDispute = {
      id: 1,
      status: DisputeStatus.PENDING,
      student_grade: {
        gradebook: {
          subject_assignment: { teacher_id: 1 },
        },
      },
    };

    it('should reject dispute successfully', async () => {
      mockTeacherContextService.teacherHelper.resolveActiveTeacher.mockResolvedValue(
        mockTeacher,
      );
      mockRepo.findDisputeById.mockResolvedValue(mockDispute);
      mockRepo.updateDispute.mockResolvedValue({});

      const result = await service.respondToDispute(1, 1, {
        reply: 'Đã xác minh',
      });

      expect(result.success).toBe(true);
      expect(mockRepo.updateDispute).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ status: DisputeStatus.REJECTED }),
        { status: DisputeStatus.PENDING },
      );
    });

    it('should throw NotFoundException when dispute not found', async () => {
      mockTeacherContextService.teacherHelper.resolveActiveTeacher.mockResolvedValue(
        mockTeacher,
      );
      mockRepo.findDisputeById.mockResolvedValue(null);

      await expect(
        service.respondToDispute(1, 999, { reply: 'test' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when teacher not owner', async () => {
      mockTeacherContextService.teacherHelper.resolveActiveTeacher.mockResolvedValue(
        { id: 999, full_name: 'Other' },
      );
      mockRepo.findDisputeById.mockResolvedValue(mockDispute);

      await expect(
        service.respondToDispute(999, 1, { reply: 'test' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when dispute not PENDING', async () => {
      mockTeacherContextService.teacherHelper.resolveActiveTeacher.mockResolvedValue(
        mockTeacher,
      );
      mockRepo.findDisputeById.mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.REJECTED,
      });

      await expect(
        service.respondToDispute(1, 1, { reply: 'test' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ─── verifyTerm ───────────────────────────────────────────────

  describe('verifyTerm', () => {
    it('should verify term successfully', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue({
        id: 1,
        name: SemesterName.SEMESTER_1,
      });
      mockRepo.findActiveStudentInClass.mockResolvedValue({ student: {} });
      mockRepo.findStudentTermDetail.mockResolvedValue([
        {
          gradebook: {
            subject_assignment: {
              subject: {
                subject_code: 'TOAN',
                evaluation_type: EvaluationType.SCORE,
                frequent_score_count: 4,
              },
              semester: { name: SemesterName.SEMESTER_1 },
            },
          },
          average_score: 8.0,
          remark_result: null,
          score_midterm: 8.0,
          score_final: 8.0,
          frequent_scores: [
            { score_value: 8 },
            { score_value: 8 },
            { score_value: 8 },
            { score_value: 8 },
          ],
          dispute: null,
          updated_at: new Date(),
          id: 1,
        },
      ]);
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue([
        makeSubjectAssignment('TOAN', 'Toán'),
      ]);
      mockRepo.findStudentGradesForYear.mockResolvedValue([]);
      mockRepo.verifyTerm.mockResolvedValue({});

      const result = await service.verifyTerm(1, {
        student_id: 1,
        term: SemesterName.SEMESTER_1,
      });

      expect(result.success).toBe(true);
    });

    it('should throw NotFoundException when semester not found', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue(null);

      await expect(
        service.verifyTerm(1, { student_id: 1, term: SemesterName.SEMESTER_1 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when student not in class', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue({
        id: 1,
        name: SemesterName.SEMESTER_1,
      });
      mockRepo.findActiveStudentInClass.mockResolvedValue(null);

      await expect(
        service.verifyTerm(1, {
          student_id: 999,
          term: SemesterName.SEMESTER_1,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when no grades', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue({
        id: 1,
        name: SemesterName.SEMESTER_1,
      });
      mockRepo.findActiveStudentInClass.mockResolvedValue({ student: {} });
      mockRepo.findStudentTermDetail.mockResolvedValue([]);

      await expect(
        service.verifyTerm(1, { student_id: 1, term: SemesterName.SEMESTER_1 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when missing grades', async () => {
      mockRepo.findSemesterByNameAndYear.mockResolvedValue({
        id: 1,
        name: SemesterName.SEMESTER_1,
      });
      mockRepo.findActiveStudentInClass.mockResolvedValue({ student: {} });
      mockRepo.findStudentTermDetail.mockResolvedValue([
        {
          gradebook: {
            subject_assignment: {
              subject: {
                subject_code: 'TOAN',
                evaluation_type: EvaluationType.SCORE,
                frequent_score_count: 4,
              },
              semester: { name: SemesterName.SEMESTER_1 },
            },
          },
          average_score: null,
          remark_result: null,
          score_midterm: null,
          score_final: null,
          frequent_scores: [],
          dispute: null,
          updated_at: new Date(),
          id: 1,
        },
      ]);

      await expect(
        service.verifyTerm(1, { student_id: 1, term: SemesterName.SEMESTER_1 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ─── exportMonitoringExcel ────────────────────────────────────

  describe('exportMonitoringExcel', () => {
    it('should return buffer and filename', async () => {
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue([]);
      mockRepo.findMonitoringData.mockResolvedValue([]);

      const result = await service.exportMonitoringExcel(1);

      expect(result.buffer).toBeDefined();
      expect(result.filename).toContain('10A1');
    });

    it('should return valid Excel with no students', async () => {
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue([]);
      mockRepo.findMonitoringData.mockResolvedValue([]);

      const result = await service.exportMonitoringExcel(1);

      expect(result.buffer).toBeInstanceOf(Buffer);
      expect(result.filename).toMatch(/\.xlsx$/);
    });
  });

  describe('getMonitoringSubjects', () => {
    it('should return unique subjects for the class', async () => {
      mockTeacherContextService.resolve.mockResolvedValue({
        classId: 10,
        assignment: mockAssignment,
      });
      mockRepo.findSubjectAssignmentsByClassAndYear.mockResolvedValue([
        { subject: { subject_code: 'TOAN', name: 'Toán học' } },
        { subject: { subject_code: 'VAN', name: 'Ngữ văn' } },
        { subject: { subject_code: 'TOAN', name: 'Toán học' } },
      ]);

      const result = await service.getMonitoringSubjects(1, 10);

      expect(result).toHaveLength(2);
      expect(result).toEqual([
        { subject_code: 'TOAN', subject_name: 'Toán học' },
        { subject_code: 'VAN', subject_name: 'Ngữ văn' },
      ]);
    });

    it('should throw ForbiddenException when classId does not match', async () => {
      mockTeacherContextService.resolve.mockResolvedValue({
        classId: 10,
        assignment: mockAssignment,
      });

      await expect(service.getMonitoringSubjects(1, 999)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
