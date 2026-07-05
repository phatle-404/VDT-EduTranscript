import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { GradebookRepository } from '../../repositories';
import { TeacherHelper } from '../../common/helpers/teacher.helper';
import { computeScoreEvaluation } from '../../common/helpers/score.helper';
import {
  DEFAULT_PAGE_SIZE,
  SCORE_MIN,
  SCORE_MAX,
  MS_PER_DAY,
  SUBMISSION_WINDOW_DAYS,
} from '../../common/constants/gradebook.constants';
import {
  MyClassesQueryDto,
  MyClassesResponseDto,
  GetSubjectAssignmentsQueryDto,
  SubjectAssignmentsResponseDto,
  GetGradebookQueryDto,
  GradebookDataResponseDto,
  GradebookFileQueryDto,
  ImportGradebookResponseDto,
  ImportedSheetResultDto,
  SaveGradebookDto,
  UploadScoreProofDto,
  MediaResponseDto,
} from '../../dtos';
import {
  buildGradebookExcelTemplate,
  parseGradebookExcelBuffer,
  ExcelClassSheetData,
  ExcelStudentGradeRow,
} from '../../common/utils/excel/gradebook-excel.util';
import {
  ExcelExportResult,
  gradebookFilename,
} from '../../common/utils/excel/excel-filename.util';
import {
  EvaluationType,
  GradebookStatus,
  MediaType,
  ProofType,
  Media,
  DisputeStatus,
} from '@prisma/client';
import { MediaService } from '../media/media.service';

@Injectable()
export class GradebookService {
  private readonly logger = new Logger(GradebookService.name);

  constructor(
    private readonly gradebookRepository: GradebookRepository,
    private readonly teacherHelper: TeacherHelper,
    private readonly mediaService: MediaService,
  ) {}

  async getMyClasses(
    userId: number,
    query: MyClassesQueryDto,
  ): Promise<MyClassesResponseDto> {
    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    const classes = await this.gradebookRepository.findActiveClassesByTeacher(
      teacher.id,
      query.academic_year,
      query.semester,
    );

    return {
      classes: classes.map((c) => ({
        id: c.class.id,
        name: c.class.name,
        grade_level: c.class.grade_level,
      })),
    };
  }

  async getSubjectAssignments(
    userId: number,
    query: GetSubjectAssignmentsQueryDto,
  ): Promise<SubjectAssignmentsResponseDto> {
    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    const assignments = await this.gradebookRepository.findSubjectAssignments(
      teacher.id,
      query.academic_year,
      query.semester,
      query.class_id,
    );

    return {
      assignments: assignments.map((a) => ({
        id: a.id,
        subject: a.subject,
        class: {
          id: a.class.id,
          name: a.class.name,
          grade_level: a.class.grade_level,
        },
        semester: { id: a.semester.id, name: a.semester.name },
        academic_year: {
          id: a.semester.academic_year.id,
          name: a.semester.academic_year.name,
        },
      })),
    };
  }

  private async syncStudentGrades(gradebookId: number, classId: number) {
    const activeStudentIds =
      await this.gradebookRepository.findActiveStudentIdsByClassId(classId);
    const existingGradeIds =
      await this.gradebookRepository.findStudentGradeIdsByGradebookId(
        gradebookId,
      );

    const missing = activeStudentIds.filter(
      (id) => !existingGradeIds.includes(id),
    );
    if (missing.length > 0) {
      await this.gradebookRepository.createEmptyStudentGrades(
        gradebookId,
        missing,
      );
    }

    return activeStudentIds.length;
  }

  async getGradebookData(
    userId: number,
    assignmentId: number,
    query: GetGradebookQueryDto,
  ): Promise<GradebookDataResponseDto> {
    const assignment =
      await this.gradebookRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw new NotFoundException('Phân công không tồn tại');
    }

    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    if (assignment.teacher_id !== teacher.id) {
      this.logger.warn(
        `[AUDIT] Unauthorized gradebook access attempt | user_id=${userId} | assignment_id=${assignmentId} | owner_teacher_id=${assignment.teacher_id}`,
      );
      throw new ForbiddenException('Bạn không có quyền xem bảng điểm này');
    }

    const gradebook =
      await this.gradebookRepository.upsertGradebook(assignmentId);

    const total = await this.syncStudentGrades(
      gradebook.id,
      assignment.class_id,
    );

    const pageNo = query.page_no ?? 1;
    const pageSize = query.page_size ?? DEFAULT_PAGE_SIZE;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);

    if (pageNo > totalPages && total > 0) {
      throw new BadRequestException(
        `page_no không hợp lệ, tổng số trang hiện tại là ${totalPages}`,
      );
    }

    const students = await this.gradebookRepository.findStudentsWithGrades(
      assignment.class_id,
      gradebook.id,
      assignment.subject.frequent_score_count,
      pageNo,
      pageSize,
    );

    const endDate = assignment.semester.end_date;
    let daysRemaining: number | null = null;
    let canSubmit = false;
    let submissionDeadline: string | null = null;

    if (endDate) {
      submissionDeadline = endDate.toISOString();
      const now = new Date();
      const diffTime = endDate.getTime() - now.getTime();
      daysRemaining = Math.ceil(diffTime / MS_PER_DAY);

      const windowStart = new Date(endDate);
      windowStart.setDate(windowStart.getDate() - SUBMISSION_WINDOW_DAYS);

      const isWithinWindow = now >= windowStart && now <= endDate;
      canSubmit =
        isWithinWindow &&
        (gradebook.status === 'DRAFT' || gradebook.status === 'REJECTED');
    } else {
      canSubmit =
        gradebook.status === 'DRAFT' || gradebook.status === 'REJECTED';
    }

    const fullGradebook =
      await this.gradebookRepository.findGradebookByAssignmentId(assignmentId);

    this.logger.log(
      `[AUDIT] getGradebookData | user_id=${userId} | assignment_id=${assignmentId} | students=${total}`,
    );

    return {
      assignment_id: assignmentId,
      subject: assignment.subject,
      class_name: assignment.class.name,
      semester_name: assignment.semester.name,
      academic_year_name: assignment.semester.academic_year.name,
      status: gradebook.status,
      rejection_note: fullGradebook?.rejection_note ?? null,
      can_submit: canSubmit,
      days_remaining: daysRemaining,
      submission_deadline: submissionDeadline,
      page_no: pageNo,
      page_size: pageSize,
      total,
      total_pages: totalPages,
      students,
    };
  }

  async exportGradebook(
    userId: number,
    query: GradebookFileQueryDto,
  ): Promise<ExcelExportResult> {
    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    const assignments = await this.gradebookRepository.findAssignmentsForExport(
      teacher.id,
      query.academic_year,
      query.semester,
      query.subject_id,
      query.class_id,
    );

    if (assignments.length === 0) {
      throw new NotFoundException(
        'Không tìm thấy phân công môn học phù hợp để xuất Excel',
      );
    }

    const classSheets: ExcelClassSheetData[] = [];
    const subject = assignments[0].subject;

    for (const assignment of assignments) {
      const gradebook = await this.gradebookRepository.upsertGradebook(
        assignment.id,
      );

      await this.syncStudentGrades(gradebook.id, assignment.class.id);

      const students =
        await this.gradebookRepository.findStudentsWithGradesForExport(
          assignment.class.id,
          gradebook.id,
          subject.frequent_score_count,
        );

      classSheets.push({
        classId: assignment.class.id,
        className: assignment.class.name,
        students: students.map(
          (s): ExcelStudentGradeRow => ({
            student_code: s.student_code,
            full_name: s.full_name,
            frequent_scores: s.frequent_scores,
            score_midterm: s.score_midterm,
            score_final: s.score_final,
            average_score: s.average_score,
            remark: s.remark,
          }),
        ),
      });
    }

    this.logger.log(
      `[AUDIT] exportGradebook | user_id=${userId} | subject=${subject.name} | classes=${classSheets.length}`,
    );

    const buffer = await buildGradebookExcelTemplate(
      subject.name,
      subject.evaluation_type,
      subject.frequent_score_count,
      query.semester,
      query.academic_year,
      classSheets,
    );

    const className = classSheets.length === 1 ? classSheets[0].className : '';

    return {
      buffer,
      filename: gradebookFilename(
        query.academic_year,
        className,
        subject.name,
        query.semester,
        teacher.full_name,
      ),
    };
  }

  async importGradebook(
    userId: number,
    fileBuffer: Buffer,
    query: GradebookFileQueryDto,
  ): Promise<ImportGradebookResponseDto> {
    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);

    this.logger.log(
      `[AUDIT] importGradebook | user_id=${userId} | subject_id=${query.subject_id} | semester=${query.semester}`,
    );

    const assignments = await this.gradebookRepository.findAssignmentsForExport(
      teacher.id,
      query.academic_year,
      query.semester,
      query.subject_id,
      query.class_id,
    );

    if (assignments.length === 0) {
      throw new NotFoundException(
        'Không tìm thấy phân công môn học phù hợp để nhập Excel',
      );
    }

    const subject = assignments[0].subject;
    const assignmentByClassName = new Map(
      assignments.map((a) => [a.class.name.toUpperCase(), a]),
    );

    const targetClassName = query.class_id
      ? assignments.find((a) => a.class.id === query.class_id)?.class.name
      : undefined;

    const parsedSheets = await parseGradebookExcelBuffer(
      fileBuffer,
      subject.evaluation_type,
      subject.frequent_score_count,
      subject.name,
      query.academic_year,
      query.semester,
      targetClassName,
    );

    const { sheetValidationResults, processedSheets, hasGlobalErrors } =
      await this.validateImportSheets(
        parsedSheets,
        assignmentByClassName,
        subject,
      );

    if (hasGlobalErrors) {
      return {
        success: false,
        message:
          'Nhập điểm thất bại. Vui lòng sửa lại các dòng lỗi trong file Excel',
        data: { processed_sheets: processedSheets },
      };
    }

    await this.executeImportTransaction(sheetValidationResults);

    return {
      success: true,
      message: 'Nhập điểm thành công cho các lớp học',
      data: {
        processed_sheets: processedSheets.map((s) => ({ ...s, errors: [] })),
      },
    };
  }

  private async validateImportSheets(
    parsedSheets: Awaited<ReturnType<typeof parseGradebookExcelBuffer>>,
    assignmentByClassName: Map<
      string,
      {
        id: number;
        class: { id: number; name: string };
        subject: {
          frequent_score_count: number;
          evaluation_type: EvaluationType;
        };
      }
    >,
    subject: {
      name: string;
      evaluation_type: EvaluationType;
      frequent_score_count: number;
    },
  ) {
    const processedSheets: ImportedSheetResultDto[] = [];
    let hasGlobalErrors = false;

    const sheetValidationResults: {
      assignmentId: number;
      gradebookId: number;
      classId: number;
      className: string;
      validRows: {
        studentId: number;
        studentCode: string;
        fullName: string;
        frequentScores: (number | null)[];
        scoreMidterm: number | null;
        scoreFinal: number | null;
        remark: string | null;
        averageScore: number | null;
        remarkResult: import('@prisma/client').RemarkResult | null;
      }[];
      errors: string[];
    }[] = [];

    for (const parsedSheet of parsedSheets) {
      const sheetName = parsedSheet.className;
      const assignment = assignmentByClassName.get(sheetName);

      if (!assignment) {
        processedSheets.push({
          class_name: sheetName,
          imported_rows: 0,
          failed_rows: parsedSheet.rows.length,
          errors: [
            `Lớp "${sheetName}" không nằm trong phân công dạy của bạn cho học kỳ/môn học này`,
          ],
        });
        hasGlobalErrors = true;
        continue;
      }

      const gradebook = await this.gradebookRepository.upsertGradebook(
        assignment.id,
      );

      if (gradebook.status !== 'DRAFT' && gradebook.status !== 'REJECTED') {
        processedSheets.push({
          class_name: sheetName,
          imported_rows: 0,
          failed_rows: parsedSheet.rows.length,
          errors: [
            `Sổ điểm lớp "${sheetName}" đã gửi duyệt hoặc phê duyệt, không thể chỉnh sửa`,
          ],
        });
        hasGlobalErrors = true;
        continue;
      }

      const result = await this.validateSheetRows(
        parsedSheet,
        assignment,
        subject,
      );

      if (result.sheetErrors.length > 0) {
        hasGlobalErrors = true;
      }

      sheetValidationResults.push({
        assignmentId: assignment.id,
        gradebookId: gradebook.id,
        classId: assignment.class.id,
        className: sheetName,
        validRows: result.validRows,
        errors: result.sheetErrors,
      });

      processedSheets.push({
        class_name: sheetName,
        imported_rows: result.validRows.length,
        failed_rows: result.failedRowCount,
        errors: result.sheetErrors,
      });
    }

    return { sheetValidationResults, processedSheets, hasGlobalErrors };
  }

  private async validateSheetRows(
    parsedSheet: {
      className: string;
      rows: {
        rowIndex: number;
        studentCode: string;
        fullName: string;
        data: {
          frequent_scores: (number | null)[];
          score_midterm: number | null;
          score_final: number | null;
          remark: string | null;
        } | null;
        error: string | null;
      }[];
    },
    assignment: {
      id: number;
      class: { id: number };
      subject: {
        evaluation_type: EvaluationType;
        frequent_score_count: number;
      };
    },
    subject: {
      evaluation_type: EvaluationType;
      frequent_score_count: number;
    },
  ) {
    const sheetErrors: string[] = [];
    const validRows: {
      studentId: number;
      studentCode: string;
      fullName: string;
      frequentScores: (number | null)[];
      scoreMidterm: number | null;
      scoreFinal: number | null;
      remark: string | null;
      averageScore: number | null;
      remarkResult: import('@prisma/client').RemarkResult | null;
    }[] = [];
    let failedRowCount = 0;

    const activeStudentIds =
      await this.gradebookRepository.findActiveStudentIdsByClassId(
        assignment.class.id,
      );
    const students =
      await this.gradebookRepository.findStudentsByIds(activeStudentIds);
    const studentByCode = new Map(
      students.map((s) => [s.student_code.trim(), s]),
    );

    for (const row of parsedSheet.rows) {
      if (row.error) {
        sheetErrors.push(
          `Dòng ${row.rowIndex} (${row.fullName || 'Không tên'}): ${row.error}`,
        );
        failedRowCount++;
        continue;
      }

      const student = studentByCode.get(row.studentCode);
      if (!student) {
        sheetErrors.push(
          `Dòng ${row.rowIndex} (${row.fullName}): Học sinh mã "${row.studentCode}" không thuộc lớp này`,
        );
        failedRowCount++;
        continue;
      }

      const { midterm, final, frequent } = this.normalizeScores(
        subject.evaluation_type,
        row.data!.score_midterm,
        row.data!.score_final,
        row.data!.frequent_scores,
      );

      const { averageScore, remarkResult } = computeScoreEvaluation(
        subject.evaluation_type,
        frequent,
        midterm,
        final,
        subject.frequent_score_count,
      );

      validRows.push({
        studentId: student.id,
        studentCode: row.studentCode,
        fullName: row.fullName,
        frequentScores: frequent,
        scoreMidterm: midterm,
        scoreFinal: final,
        remark: row.data!.remark,
        averageScore,
        remarkResult,
      });
    }

    return { validRows, sheetErrors, failedRowCount };
  }

  private async executeImportTransaction(
    sheetValidationResults: {
      assignmentId: number;
      gradebookId: number;
      classId: number;
      className: string;
      validRows: {
        studentId: number;
        frequentScores: (number | null)[];
        scoreMidterm: number | null;
        scoreFinal: number | null;
        remark: string | null;
        averageScore: number | null;
        remarkResult: import('@prisma/client').RemarkResult | null;
      }[];
    }[],
  ) {
    await this.gradebookRepository.prisma.$transaction(async (tx) => {
      await this.gradebookRepository.resetFrequentScoreSequence(tx);

      for (const result of sheetValidationResults) {
        const activeIds =
          await this.gradebookRepository.findActiveStudentIdsByClassIdTx(
            result.classId,
            tx,
          );

        const gradeIdMap =
          await this.gradebookRepository.findStudentGradeMapByGradebookIdTx(
            result.gradebookId,
            tx,
          );

        const missing = activeIds.filter((id) => !gradeIdMap.has(id));
        if (missing.length > 0) {
          const newIds = await this.gradebookRepository.createStudentGradesTx(
            result.gradebookId,
            missing,
            tx,
          );
          newIds.forEach((v, k) => gradeIdMap.set(k, v));
        }

        for (const row of result.validRows) {
          const gradeId = gradeIdMap.get(row.studentId);
          if (!gradeId) continue;

          await this.gradebookRepository.updateStudentGradeTx(
            gradeId,
            {
              score_midterm: row.scoreMidterm,
              score_final: row.scoreFinal,
              average_score: row.averageScore,
              remark_result: row.remarkResult,
              remark: row.remark,
            },
            tx,
          );

          for (let idx = 0; idx < row.frequentScores.length; idx++) {
            await this.gradebookRepository.upsertFrequentScoreTx(
              gradeId,
              idx,
              row.frequentScores[idx],
              tx,
            );
          }

          await this.gradebookRepository.deleteExcessFrequentScoresTx(
            gradeId,
            row.frequentScores.length,
            tx,
          );
        }
      }
    });
  }

  async saveGradebookData(
    userId: number,
    assignmentId: number,
    body: SaveGradebookDto,
  ): Promise<{ success: boolean; message: string }> {
    const assignment =
      await this.gradebookRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw new NotFoundException('Phân công không tồn tại');
    }

    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);
    if (assignment.teacher_id !== teacher.id) {
      throw new ForbiddenException(
        'Bạn không có quyền chỉnh sửa bảng điểm này',
      );
    }

    // Check deadline TRƯỚC (không cần tx)
    const endDate = assignment.semester.end_date;
    if (endDate && new Date() > endDate) {
      throw new BadRequestException(
        'Đã quá hạn nộp điểm học kỳ, sổ điểm đã bị khóa',
      );
    }

    this.logger.log(
      `[AUDIT] saveGradebookData | user_id=${userId} | assignment_id=${assignmentId} | students=${body.students.length}`,
    );

    const evaluationType = assignment.subject.evaluation_type;
    const frequentScoreCount = assignment.subject.frequent_score_count;

    await this.gradebookRepository.prisma.$transaction(async (tx) => {
      // Re-fetch gradebook TRONG tx để tránh race condition
      const gradebook = await this.gradebookRepository.upsertGradebookTx(
        assignmentId,
        tx,
      );
      const isLocked =
        gradebook.status !== GradebookStatus.DRAFT &&
        gradebook.status !== GradebookStatus.REJECTED;

      if (isLocked) {
        const studentGrades = await tx.studentGrade.findMany({
          where: { gradebook_id: gradebook.id },
          include: { dispute: true },
        });

        for (const row of body.students) {
          const existingGrade = studentGrades.find(
            (sg) => sg.student_id === row.student_id,
          );
          const hasPendingDispute =
            existingGrade?.dispute &&
            existingGrade.dispute.status === DisputeStatus.PENDING;
          if (!hasPendingDispute) {
            throw new BadRequestException(
              'Sổ điểm đã khóa. Bạn chỉ được phép cập nhật điểm cho những học sinh có khiếu nại đang chờ xử lý.',
            );
          }
        }
      }

      await this.gradebookRepository.resetFrequentScoreSequence(tx);

      const gradeIdMap =
        await this.gradebookRepository.findStudentGradeMapByGradebookIdTx(
          gradebook.id,
          tx,
        );

      for (const row of body.students) {
        const gradeId = gradeIdMap.get(row.student_id);
        if (!gradeId) {
          throw new BadRequestException(
            `Học sinh có ID ${row.student_id} không tồn tại trong lớp học này`,
          );
        }

        const { midterm, final, frequent } = this.normalizeScores(
          evaluationType,
          row.score_midterm,
          row.score_final,
          row.frequent_scores,
        );

        const { averageScore, remarkResult } = computeScoreEvaluation(
          evaluationType,
          frequent,
          midterm,
          final,
          frequentScoreCount,
        );

        await this.gradebookRepository.updateStudentGradeTx(
          gradeId,
          {
            score_midterm: midterm,
            score_final: final,
            average_score: averageScore,
            remark_result: remarkResult,
            remark: row.remark,
          },
          tx,
        );

        await this.gradebookRepository.deleteExcessFrequentScoresTx(
          gradeId,
          frequent.length,
          tx,
        );

        for (let idx = 0; idx < frequent.length; idx++) {
          await this.gradebookRepository.upsertFrequentScoreTx(
            gradeId,
            idx,
            frequent[idx],
            tx,
          );
        }

        const dispute = await tx.gradeDispute.findFirst({
          where: {
            student_grade_id: gradeId,
            status: DisputeStatus.PENDING,
          },
        });
        if (dispute) {
          await tx.gradeDispute.update({
            where: { id: dispute.id },
            data: {
              status: DisputeStatus.RESOLVED,
              reply: 'Đã xác minh và cập nhật lại điểm.',
              replied_at: new Date(),
            },
          });
        }
      }
    });

    return { success: true, message: 'Lưu điểm thành công' };
  }

  private normalizeScores(
    evaluationType: EvaluationType,
    midterm: number | null,
    final: number | null,
    frequent: (number | null)[],
  ) {
    if (evaluationType === EvaluationType.SCORE) {
      const normalizedMidterm =
        midterm !== null ? Math.round(midterm * 10) / 10 : null;
      const normalizedFinal =
        final !== null ? Math.round(final * 10) / 10 : null;

      if (
        normalizedMidterm !== null &&
        (normalizedMidterm < SCORE_MIN || normalizedMidterm > SCORE_MAX)
      ) {
        throw new BadRequestException('Điểm số phải từ 0 đến 10');
      }
      if (
        normalizedFinal !== null &&
        (normalizedFinal < SCORE_MIN || normalizedFinal > SCORE_MAX)
      ) {
        throw new BadRequestException('Điểm số phải từ 0 đến 10');
      }

      const normalizedFreq = frequent.map((val) => {
        if (val === null) return null;
        const v = Math.round(val * 10) / 10;
        if (v < SCORE_MIN || v > SCORE_MAX) {
          throw new BadRequestException('Điểm số phải từ 0 đến 10');
        }
        return v;
      });

      return {
        midterm: normalizedMidterm,
        final: normalizedFinal,
        frequent: normalizedFreq,
      };
    }

    if (midterm !== null && midterm !== 1.0 && midterm !== 0.0) {
      throw new BadRequestException('Điểm thi giữa kỳ nhận xét không hợp lệ');
    }
    if (final !== null && final !== 1.0 && final !== 0.0) {
      throw new BadRequestException('Điểm thi cuối kỳ nhận xét không hợp lệ');
    }
    for (const val of frequent) {
      if (val !== null && val !== 1.0 && val !== 0.0) {
        throw new BadRequestException(
          'Điểm đánh giá thường xuyên nhận xét không hợp lệ',
        );
      }
    }

    return { midterm, final, frequent };
  }

  async submitGradebook(
    userId: number,
    assignmentId: number,
  ): Promise<{ success: boolean; message: string }> {
    const assignment =
      await this.gradebookRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw new NotFoundException('Phân công không tồn tại');
    }

    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);
    if (assignment.teacher_id !== teacher.id) {
      throw new ForbiddenException('Bạn không có quyền nộp bảng điểm này');
    }

    const gradebook =
      await this.gradebookRepository.upsertGradebook(assignmentId);

    if (
      gradebook.status !== GradebookStatus.DRAFT &&
      gradebook.status !== GradebookStatus.REJECTED
    ) {
      throw new BadRequestException('Sổ điểm đã được nộp hoặc đã được duyệt');
    }

    const endDate = assignment.semester.end_date;
    const now = new Date();
    if (endDate) {
      if (now > endDate) {
        throw new BadRequestException(
          'Đã quá hạn nộp điểm học kỳ, sổ điểm đã bị khóa',
        );
      }
      const windowStart = new Date(endDate);
      windowStart.setDate(windowStart.getDate() - SUBMISSION_WINDOW_DAYS);
      if (now < windowStart) {
        throw new BadRequestException('Chưa đến thời gian nộp điểm học kỳ');
      }
    }

    const evaluationType = assignment.subject.evaluation_type;
    const frequentScoreCount = assignment.subject.frequent_score_count;
    const students =
      await this.gradebookRepository.findStudentsWithGradesForExport(
        assignment.class_id,
        gradebook.id,
        frequentScoreCount,
      );

    const incompleteStudents: string[] = [];
    const invalidStudents: string[] = [];

    for (const student of students) {
      const hasAll =
        student.frequent_scores.length >= frequentScoreCount &&
        student.frequent_scores.every((s) => s !== null) &&
        student.score_midterm !== null &&
        student.score_final !== null;

      if (!hasAll) {
        incompleteStudents.push(student.full_name);
        continue;
      }

      // Kiểm tra minh chứng Giữa kỳ
      const hasMidtermProof = student.score_proofs.some(
        (p) => p.proof_type === ProofType.MIDTERM,
      );
      // Kiểm tra minh chứng Cuối kỳ
      const hasFinalProof = student.score_proofs.some(
        (p) => p.proof_type === ProofType.FINAL,
      );

      if (!hasMidtermProof || !hasFinalProof) {
        incompleteStudents.push(
          `${student.full_name} (Thiếu minh chứng Giữa kỳ/Cuối kỳ)`,
        );
        continue;
      }

      if (evaluationType === EvaluationType.SCORE) {
        for (const s of student.frequent_scores) {
          if (s === null || s < SCORE_MIN || s > SCORE_MAX) {
            invalidStudents.push(student.full_name);
            break;
          }
        }
        if (
          student.score_midterm! < SCORE_MIN ||
          student.score_midterm! > SCORE_MAX ||
          student.score_final! < SCORE_MIN ||
          student.score_final! > SCORE_MAX
        ) {
          invalidStudents.push(student.full_name);
        }
      } else {
        for (const s of student.frequent_scores) {
          if (s !== null && s !== 0 && s !== 1) {
            invalidStudents.push(student.full_name);
            break;
          }
        }
        if (
          student.score_midterm !== null &&
          student.score_midterm !== 0 &&
          student.score_midterm !== 1
        ) {
          invalidStudents.push(student.full_name);
        }
        if (
          student.score_final !== null &&
          student.score_final !== 0 &&
          student.score_final !== 1
        ) {
          invalidStudents.push(student.full_name);
        }
      }
    }

    if (incompleteStudents.length > 0) {
      throw new BadRequestException(
        `Các học sinh chưa nhập đủ điểm: ${incompleteStudents.join(', ')}`,
      );
    }

    if (invalidStudents.length > 0) {
      throw new BadRequestException(
        `Các học sinh có điểm không hợp lệ: ${invalidStudents.join(', ')}`,
      );
    }

    await this.gradebookRepository.updateGradebookStatus(
      gradebook.id,
      GradebookStatus.PENDING,
      { submitted_at: now },
    );

    this.logger.log(
      `[AUDIT] submitGradebook | user_id=${userId} | assignment_id=${assignmentId}`,
    );

    return { success: true, message: 'Nộp điểm thành công' };
  }

  async previewImportExcel(fileBuffer: Buffer): Promise<{
    success: boolean;
    data: { sheets: { name: string; rowCount: number }[] };
  }> {
    const workbook = new ExcelJS.Workbook();
    // @ts-expect-error TS2345: Node Buffer vs ExcelJS Buffer mismatch
    await workbook.xlsx.load(fileBuffer);

    const sheets: { name: string; rowCount: number }[] = [];

    workbook.eachSheet((sheet: ExcelJS.Worksheet) => {
      if (
        sheet.name.toLowerCase().includes('hướng dẫn') ||
        sheet.name.toLowerCase().includes('huongdan') ||
        sheet.state === 'hidden'
      ) {
        return;
      }

      let rowCount = 0;
      sheet.eachRow((row: ExcelJS.Row, rowNumber: number) => {
        if (rowNumber >= 5) {
          const studentCode = row.getCell(2).value;
          if (studentCode) {
            rowCount++;
          }
        }
      });

      sheets.push({ name: sheet.name, rowCount });
    });

    return { success: true, data: { sheets } };
  }

  async uploadScoreProofs(
    userId: number,
    assignmentId: number,
    studentId: number,
    body: UploadScoreProofDto,
    files: Express.Multer.File[],
  ): Promise<MediaResponseDto[]> {
    const assignment =
      await this.gradebookRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw new NotFoundException('Phân công không tồn tại');
    }

    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);
    if (assignment.teacher_id !== teacher.id) {
      throw new ForbiddenException(
        'Bạn không có quyền quản lý minh chứng của bảng điểm này',
      );
    }

    const gradebook =
      await this.gradebookRepository.upsertGradebook(assignmentId);

    if (
      gradebook.status !== GradebookStatus.DRAFT &&
      gradebook.status !== GradebookStatus.REJECTED
    ) {
      throw new BadRequestException(
        'Sổ điểm đã được nộp hoặc đã được duyệt, không thể tải lên minh chứng',
      );
    }

    const studentGrade =
      await this.gradebookRepository.prisma.studentGrade.findFirst({
        where: {
          student_id: studentId,
          gradebook_id: gradebook.id,
        },
      });

    if (!studentGrade) {
      throw new NotFoundException('Không tìm thấy dòng điểm của học sinh này');
    }

    let currentProofsCount = 0;
    let frequentScoreRecord = null;

    if (body.proof_type === ProofType.FREQUENT) {
      if (body.score_index === undefined) {
        throw new BadRequestException(
          'Vui lòng cung cấp index của cột điểm thường xuyên',
        );
      }
      frequentScoreRecord =
        await this.gradebookRepository.prisma.frequentScore.findUnique({
          where: {
            student_grade_id_score_index: {
              student_grade_id: studentGrade.id,
              score_index: body.score_index,
            },
          },
        });

      if (!frequentScoreRecord) {
        throw new BadRequestException(
          'Cột điểm thường xuyên chưa có điểm, vui lòng nhập điểm trước khi tải lên minh chứng',
        );
      }

      currentProofsCount = await this.gradebookRepository.prisma.media.count({
        where: { frequent_score_id: frequentScoreRecord.id },
      });
    } else {
      currentProofsCount = await this.gradebookRepository.prisma.media.count({
        where: {
          student_grade_id: studentGrade.id,
          proof_type: body.proof_type,
        },
      });
    }

    if (currentProofsCount + files.length > 5) {
      throw new BadRequestException(
        'Vượt quá số lượng tệp minh chứng cho phép (tối đa 5 tệp cho một cột điểm)',
      );
    }

    const uploadedUrls: string[] = [];
    try {
      for (const file of files) {
        const fileUrl = await this.mediaService.uploadFile(
          file,
          `vdt/proofs/${assignmentId}/${studentId}`,
        );
        uploadedUrls.push(fileUrl);
      }
    } catch (error) {
      for (const url of uploadedUrls) {
        const publicId = this.mediaService.getPublicId(url);
        if (publicId) {
          await this.mediaService.deleteFile(url).catch((err: unknown) => {
            const errMsg = err instanceof Error ? err.message : String(err);
            this.logger.error(
              `[AUDIT] Rollback Cloudinary failed for ${publicId} | error=${errMsg}`,
            );
          });
        }
      }
      throw error;
    }

    const frequentScoreId = frequentScoreRecord?.id ?? null;
    const createdMedias: Media[] = [];
    try {
      for (const imageUrl of uploadedUrls) {
        const media = await this.gradebookRepository.prisma.media.create({
          data: {
            image_url: imageUrl,
            media_type: MediaType.SCORE_PROOF,
            proof_type: body.proof_type,
            score_index: body.score_index ?? null,
            uploaded_by_teacher_id: teacher.id,
            student_grade_id:
              body.proof_type !== ProofType.FREQUENT ? studentGrade.id : null,
            frequent_score_id:
              body.proof_type === ProofType.FREQUENT ? frequentScoreId : null,
          },
        });
        createdMedias.push(media);
      }
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `[AUDIT] Database write failed for proofs. Rolling back Cloudinary uploads. error=${errMsg}`,
      );
      for (const url of uploadedUrls) {
        const publicId = this.mediaService.getPublicId(url);
        if (publicId) {
          await this.mediaService.deleteFile(url).catch((err: unknown) => {
            const errMsg = err instanceof Error ? err.message : String(err);
            this.logger.error(
              `[AUDIT] Rollback Cloudinary failed during DB error fallback | ${publicId} | error=${errMsg}`,
            );
          });
        }
      }
      throw new BadRequestException(
        'Lưu thông tin minh chứng thất bại, vui lòng thử lại',
      );
    }

    this.logger.log(
      `[AUDIT] Uploaded ${files.length} proofs successfully for studentId=${studentId} | assignmentId=${assignmentId} | teacherId=${teacher.id}`,
    );

    return createdMedias.map((m) => ({
      id: m.id,
      image_url: m.image_url,
      media_type: m.media_type,
      proof_type: m.proof_type,
      score_index: m.score_index,
      uploaded_at: m.uploaded_at,
    }));
  }

  async deleteScoreProof(
    userId: number,
    assignmentId: number,
    studentId: number,
    mediaId: number,
  ): Promise<{ success: boolean; message: string }> {
    const assignment =
      await this.gradebookRepository.findAssignmentById(assignmentId);
    if (!assignment) {
      throw new NotFoundException('Phân công không tồn tại');
    }

    const teacher = await this.teacherHelper.resolveActiveTeacher(userId);
    if (assignment.teacher_id !== teacher.id) {
      throw new ForbiddenException(
        'Bạn không có quyền quản lý minh chứng của bảng điểm này',
      );
    }

    const gradebook =
      await this.gradebookRepository.upsertGradebook(assignmentId);

    if (
      gradebook.status !== GradebookStatus.DRAFT &&
      gradebook.status !== GradebookStatus.REJECTED
    ) {
      throw new BadRequestException(
        'Sổ điểm đã được nộp hoặc đã được duyệt, không thể xóa minh chứng',
      );
    }

    const media = await this.gradebookRepository.prisma.media.findUnique({
      where: { id: mediaId },
    });

    if (!media || media.media_type !== MediaType.SCORE_PROOF) {
      throw new NotFoundException('Không tìm thấy minh chứng bài thi');
    }

    const studentGrade =
      await this.gradebookRepository.prisma.studentGrade.findFirst({
        where: {
          student_id: studentId,
          gradebook_id: gradebook.id,
        },
      });

    if (!studentGrade) {
      throw new NotFoundException('Không tìm thấy dòng điểm của học sinh này');
    }

    const isMidtermFinalProof = media.student_grade_id === studentGrade.id;
    let isFrequentProof = false;

    if (media.frequent_score_id) {
      const frequentScore =
        await this.gradebookRepository.prisma.frequentScore.findUnique({
          where: { id: media.frequent_score_id },
        });
      if (frequentScore && frequentScore.student_grade_id === studentGrade.id) {
        isFrequentProof = true;
      }
    }

    if (!isMidtermFinalProof && !isFrequentProof) {
      throw new ForbiddenException('Minh chứng không thuộc về học sinh này');
    }

    await this.gradebookRepository.prisma.media.delete({
      where: { id: mediaId },
    });

    const publicId = this.mediaService.getPublicId(media.image_url);
    if (publicId) {
      await this.mediaService
        .deleteFile(media.image_url)
        .catch((err: unknown) => {
          const errMsg = err instanceof Error ? err.message : String(err);
          this.logger.error(
            `[AUDIT] Delete Cloudinary file failed | publicId=${publicId} | error=${errMsg}`,
          );
        });
    }

    this.logger.log(
      `[AUDIT] Deleted proof mediaId=${mediaId} successfully for studentId=${studentId} | assignmentId=${assignmentId} | teacherId=${teacher.id}`,
    );

    return { success: true, message: 'Xóa minh chứng bài thi thành công' };
  }
}
