import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  SemesterName,
  AcademicRank,
  EvaluationType,
  RemarkResult,
  DisputeStatus,
  GradebookStatus,
} from '@prisma/client';
import {
  StudentMonitoringRepository,
  StudentWithMonitoring,
  StudentGradeWithDetail,
} from '../repositories/student-monitoring.repository';
import { TeacherContextService } from '../services/teacher-context.service';
import {
  GetMonitoringQueryDto,
  StudentMonitoringResponseDto,
  StudentTermDetailResponseDto,
  CreateDisputeDto,
  VerifyTermDto,
  StudentMonitoringRowDto,
  MonitoringSubjectGradeDto,
  MonitoringTabCountsDto,
  DetailSubjectGradeDto,
  ScoreDetailDto,
  RespondDisputeDto,
  ExportMonitoringQueryDto,
  TermFilter,
} from '../dtos';
import {
  buildMonitoringExcel,
  ExcelDetailedGradeRow,
} from '../common/utils/excel/student-monitoring.excel.util';
import {
  ExcelExportResult,
  monitoringSummaryFilename,
} from '../common/utils/excel/excel-filename.util';

interface TermSummaryLike {
  semester?: { name: string };
  is_verified: boolean;
}

interface DisputeLike {
  status: DisputeStatus;
  reason: string;
  reply?: string | null;
}

type SubjectInfo = { code: string; name: string; type: EvaluationType };

@Injectable()
export class StudentMonitoringService {
  private readonly logger = new Logger(StudentMonitoringService.name);

  constructor(
    private readonly monitoringRepository: StudentMonitoringRepository,
    private readonly teacherContextService: TeacherContextService,
  ) {}

  // ─── Shared helpers ───────────────────────────────────────────────

  private _toRemark(val: number | null): RemarkResult | null {
    if (val === null) return null;
    return val === 1 ? RemarkResult.PASS : RemarkResult.FAIL;
  }

  private _normalizeRemark(
    val: RemarkResult | null | undefined,
  ): RemarkResult | null {
    if (val === RemarkResult.PASS) return RemarkResult.PASS;
    if (val === RemarkResult.FAIL) return RemarkResult.FAIL;
    return null;
  }

  private _calculateYearlyAverage(
    semester1: number | null,
    semester2: number | null,
  ): number | null {
    if (semester1 === null || semester2 === null) return null;
    return Math.round(((semester1 + semester2 * 2) / 3) * 10) / 10;
  }

  private _calculateTermGpa(
    subjects: MonitoringSubjectGradeDto[],
    term: 'semester_1' | 'semester_2',
  ): number | null {
    const graded = subjects.filter(
      (s) => s.evaluation_type === EvaluationType.SCORE,
    );
    let total = 0;
    let count = 0;
    for (const s of graded) {
      const val = s[term].average_score;
      if (typeof val === 'number') {
        total += val;
        count++;
      }
    }
    if (count === 0 || count < graded.length) return null;
    return Math.round((total / count) * 10) / 10;
  }

  private _calculateYearGpa(
    hk1Gpa: number | null,
    hk2Gpa: number | null,
  ): number | null {
    if (hk1Gpa === null || hk2Gpa === null) return null;
    return Math.round(((hk1Gpa + hk2Gpa * 2) / 3) * 10) / 10;
  }

  private _evaluateRank(
    scores: number[],
    remarks: number[],
    minPassCount: number = 6,
  ): AcademicRank {
    const allRemarksPass = remarks.every((r) => r === 1);
    const allScoresGe6_5 = scores.every((s) => s >= 6.5);
    const countScoresGe9_0 = scores.filter((s) => s >= 9.0).length;
    if (allRemarksPass && allScoresGe6_5 && countScoresGe9_0 >= minPassCount) {
      return AcademicRank.EXCELLENT;
    }

    const countScoresGe8_0 = scores.filter((s) => s >= 8.0).length;
    if (allRemarksPass && allScoresGe6_5 && countScoresGe8_0 >= minPassCount) {
      return AcademicRank.GOOD;
    }

    const allScoresGe5_0 = scores.every((s) => s >= 5.0);
    const countScoresGe6_5 = scores.filter((s) => s >= 6.5).length;
    if (allRemarksPass && allScoresGe5_0 && countScoresGe6_5 >= minPassCount) {
      return AcademicRank.FAIR;
    }

    const failedRemarksCount = remarks.filter((r) => r === 0).length;
    const countScoresGe5_0 = scores.filter((s) => s >= 5.0).length;
    const noScoreLt3_5 = scores.every((s) => s >= 3.5);
    if (
      failedRemarksCount <= 1 &&
      countScoresGe5_0 >= minPassCount &&
      noScoreLt3_5
    ) {
      return AcademicRank.PASS;
    }

    return AcademicRank.FAIL;
  }

  private _evaluateTermRank(
    subjects: MonitoringSubjectGradeDto[],
    term: 'semester_1' | 'semester_2',
  ): AcademicRank {
    const gradedScores = subjects
      .filter((s) => s.evaluation_type === EvaluationType.SCORE)
      .map((s) => s[term].average_score);
    const remarkScores = subjects
      .filter((s) => s.evaluation_type === EvaluationType.REMARK)
      .map((s) => s[term].average_score);

    if (
      gradedScores.some((val) => val === null) ||
      remarkScores.some((val) => val === null)
    ) {
      return AcademicRank.FAIL;
    }

    const scores = gradedScores as number[];
    const remarks = remarkScores.map((r) => (r === RemarkResult.PASS ? 1 : 0));
    return this._evaluateRank(scores, remarks);
  }

  private _evaluateYearRank(
    subjects: MonitoringSubjectGradeDto[],
  ): AcademicRank {
    const rawYearlyScores = subjects
      .filter((s) => s.evaluation_type === EvaluationType.SCORE)
      .map((s) => s.yearly.average_score);
    const rawYearlyRemarks = subjects
      .filter((s) => s.evaluation_type === EvaluationType.REMARK)
      .map((s) => s.yearly.average_score);

    if (
      rawYearlyScores.some((val) => val === null) ||
      rawYearlyRemarks.some((val) => val === null)
    ) {
      return AcademicRank.FAIL;
    }

    const scores = rawYearlyScores as number[];
    const yearlyRemarks = (rawYearlyRemarks as (RemarkResult | null)[]).map(
      (r) => (r === RemarkResult.PASS ? 1 : 0),
    );
    return this._evaluateRank(scores, yearlyRemarks);
  }

  private _buildUniqueSubjectsList(
    subjectAssignments: {
      subject: {
        subject_code: string;
        name: string;
        evaluation_type: EvaluationType;
      };
    }[],
  ): SubjectInfo[] {
    const map = new Map<string, SubjectInfo>();
    for (const sa of subjectAssignments) {
      map.set(sa.subject.subject_code, {
        code: sa.subject.subject_code,
        name: sa.subject.name,
        type: sa.subject.evaluation_type,
      });
    }
    return Array.from(map.values());
  }

  private _computeSubjectTbms(
    subj: SubjectInfo,
    hk1Grade:
      | { average_score?: number | null; remark_result?: RemarkResult | null }
      | undefined,
    hk2Grade:
      | { average_score?: number | null; remark_result?: RemarkResult | null }
      | undefined,
  ): {
    semester1Tbm: number | null | RemarkResult;
    semester2Tbm: number | null | RemarkResult;
    yearlyTbm: number | null | RemarkResult;
  } {
    if (subj.type === EvaluationType.SCORE) {
      const s1 = hk1Grade?.average_score ?? null;
      const s2 = hk2Grade?.average_score ?? null;
      return {
        semester1Tbm: s1,
        semester2Tbm: s2,
        yearlyTbm: this._calculateYearlyAverage(s1, s2),
      };
    }

    const s1 = this._normalizeRemark(hk1Grade?.remark_result);
    const s2 = this._normalizeRemark(hk2Grade?.remark_result);
    let yearly: RemarkResult | null = null;
    if (s2 === RemarkResult.PASS) yearly = RemarkResult.PASS;
    else if (s2 === RemarkResult.FAIL) yearly = RemarkResult.FAIL;
    return { semester1Tbm: s1, semester2Tbm: s2, yearlyTbm: yearly };
  }

  private _buildStudentSubjects(
    subjectsList: SubjectInfo[],
    studentGrades: {
      gradebook: {
        subject_assignment: {
          subject: { subject_code: string };
          semester: { name: SemesterName };
        };
      };
      average_score?: number | null;
      remark_result?: RemarkResult | null;
    }[],
  ): MonitoringSubjectGradeDto[] {
    return subjectsList.map((subj) => {
      const hk1Grade = studentGrades.find(
        (sg) =>
          sg.gradebook.subject_assignment.subject.subject_code === subj.code &&
          sg.gradebook.subject_assignment.semester.name ===
            SemesterName.SEMESTER_1,
      );
      const hk2Grade = studentGrades.find(
        (sg) =>
          sg.gradebook.subject_assignment.subject.subject_code === subj.code &&
          sg.gradebook.subject_assignment.semester.name ===
            SemesterName.SEMESTER_2,
      );

      const { semester1Tbm, semester2Tbm, yearlyTbm } =
        this._computeSubjectTbms(subj, hk1Grade, hk2Grade);

      return {
        subject_code: subj.code,
        subject_name: subj.name,
        evaluation_type: subj.type,
        semester_1: { average_score: semester1Tbm },
        semester_2: { average_score: semester2Tbm },
        yearly: { average_score: yearlyTbm },
      };
    });
  }

  private _buildMonitoringRows(
    studentsData: StudentWithMonitoring[],
    subjectsList: SubjectInfo[],
  ): StudentMonitoringRowDto[] {
    return studentsData.map((student) => {
      const studentSubjects = this._buildStudentSubjects(
        subjectsList,
        student.student_grades,
      );

      const termSummaries =
        student.term_summaries as unknown as TermSummaryLike[];
      const term1Summary = termSummaries.find(
        (ts) => ts.semester?.name === SemesterName.SEMESTER_1,
      );
      const term2Summary = termSummaries.find(
        (ts) => ts.semester?.name === SemesterName.SEMESTER_2,
      );

      return {
        student_id: student.id,
        student_code: student.student_code,
        full_name: student.full_name,
        gender: student.gender,
        is_verified_semester_1: term1Summary?.is_verified ?? false,
        is_verified_semester_2: term2Summary?.is_verified ?? false,
        subjects: studentSubjects,
      };
    });
  }

  private _isIncomplete(
    row: StudentMonitoringRowDto,
    term: TermFilter,
  ): boolean {
    if (term === 'SEMESTER_1') {
      return (
        row.subjects.some((s) => s.semester_1.average_score === null) ||
        !row.is_verified_semester_1
      );
    }
    if (term === 'SEMESTER_2') {
      return (
        row.subjects.some((s) => s.semester_2.average_score === null) ||
        !row.is_verified_semester_2
      );
    }
    return (
      this._isIncomplete(row, 'SEMESTER_1') ||
      this._isIncomplete(row, 'SEMESTER_2')
    );
  }

  private _filterByTab(
    rows: StudentMonitoringRowDto[],
    tab: string | undefined,
    term: TermFilter,
  ): { filtered: StudentMonitoringRowDto[]; counts: MonitoringTabCountsDto } {
    const counts: MonitoringTabCountsDto = {
      all: rows.length,
      excellent: 0,
      good: 0,
      fair: 0,
      pass: 0,
      fail: 0,
      incomplete: 0,
    };

    const filtered = rows.filter((row) => {
      const semester1Rank = this._evaluateTermRank(row.subjects, 'semester_1');
      const semester2Rank = this._evaluateTermRank(row.subjects, 'semester_2');
      const yearlyRank = this._evaluateYearRank(row.subjects);

      const rankByTerm =
        term === 'SEMESTER_1'
          ? semester1Rank
          : term === 'SEMESTER_2'
            ? semester2Rank
            : null;

      const isRank = (rank: AcademicRank) =>
        rankByTerm !== null
          ? rankByTerm === rank
          : semester1Rank === rank ||
            semester2Rank === rank ||
            yearlyRank === rank;

      const isExcellent = isRank(AcademicRank.EXCELLENT);
      const isGood = isRank(AcademicRank.GOOD);
      const isFair = isRank(AcademicRank.FAIR);
      const isPass = isRank(AcademicRank.PASS);
      const isFail = isRank(AcademicRank.FAIL);

      const hasIncomplete = this._isIncomplete(row, term);
      if (hasIncomplete) counts.incomplete++;

      if (!hasIncomplete) {
        if (isExcellent) counts.excellent++;
        if (isGood) counts.good++;
        if (isFair) counts.fair++;
        if (isPass) counts.pass++;
        if (isFail) counts.fail++;
      }

      if (!tab || tab === 'ALL') return true;
      if (tab === 'INCOMPLETE') return hasIncomplete;
      if (tab === AcademicRank.EXCELLENT) return !hasIncomplete && isExcellent;
      if (tab === AcademicRank.GOOD) return !hasIncomplete && isGood;
      if (tab === AcademicRank.FAIR) return !hasIncomplete && isFair;
      if (tab === AcademicRank.PASS) return !hasIncomplete && isPass;
      if (tab === AcademicRank.FAIL) return !hasIncomplete && isFail;
      return true;
    });

    return { filtered, counts };
  }

  private _paginate<T>(
    items: T[],
    pageNo: number,
    pageSize: number,
  ): { paginated: T[]; totalPages: number } {
    const totalPages = Math.ceil(items.length / pageSize);
    const startIdx = (pageNo - 1) * pageSize;
    return {
      paginated: items.slice(startIdx, startIdx + pageSize),
      totalPages,
    };
  }

  private _buildEmptyScoreDetail(): ScoreDetailDto {
    return {
      frequent: [],
      midterm: null,
      final: null,
      average_score: null,
      updated_at: '',
      is_disputed: false,
    };
  }

  // ─── Public methods ───────────────────────────────────────────────

  async getMonitoringGrid(
    userId: number,
    query: GetMonitoringQueryDto,
  ): Promise<StudentMonitoringResponseDto> {
    const { classId, assignment } =
      await this.teacherContextService.resolve(userId);

    const subjectAssignments =
      await this.monitoringRepository.findSubjectAssignmentsByClassAndYear(
        classId,
        assignment.class.academic_year.id,
      );
    const subjectsList = this._buildUniqueSubjectsList(subjectAssignments);

    const studentsData = await this.monitoringRepository.findMonitoringData(
      classId,
      query.search,
    );
    const allRows = this._buildMonitoringRows(studentsData, subjectsList);

    const { filtered, counts } = this._filterByTab(
      allRows,
      query.tab,
      query.term ?? 'YEARLY',
    );

    if (query.sort_by === 'gpa') {
      const term = query.term ?? 'YEARLY';
      filtered.sort((a, b) => {
        const gpaA =
          term === 'SEMESTER_1'
            ? this._calculateTermGpa(a.subjects, 'semester_1')
            : term === 'SEMESTER_2'
              ? this._calculateTermGpa(a.subjects, 'semester_2')
              : this._calculateYearGpa(
                  this._calculateTermGpa(a.subjects, 'semester_1'),
                  this._calculateTermGpa(a.subjects, 'semester_2'),
                );
        const gpaB =
          term === 'SEMESTER_1'
            ? this._calculateTermGpa(b.subjects, 'semester_1')
            : term === 'SEMESTER_2'
              ? this._calculateTermGpa(b.subjects, 'semester_2')
              : this._calculateYearGpa(
                  this._calculateTermGpa(b.subjects, 'semester_1'),
                  this._calculateTermGpa(b.subjects, 'semester_2'),
                );
        if (gpaA === null && gpaB === null) return 0;
        if (gpaA === null) return 1;
        if (gpaB === null) return -1;
        return query.sort_dir === 'asc' ? gpaA - gpaB : gpaB - gpaA;
      });
    }

    const pageNo = query.page_no ?? 1;
    const pageSize = query.page_size ?? 10;
    const { paginated, totalPages } = this._paginate(
      filtered,
      pageNo,
      pageSize,
    );

    return {
      class_id: classId,
      class_name: assignment.class.name,
      page_no: pageNo,
      page_size: pageSize,
      total: filtered.length,
      total_pages: totalPages,
      tab_counts: counts,
      students: paginated,
    };
  }

  async getStudentTermDetail(
    userId: number,
    studentId: number,
    term: SemesterName,
  ): Promise<StudentTermDetailResponseDto> {
    const { classId, assignment } =
      await this.teacherContextService.resolve(userId);

    const semester = await this.monitoringRepository.findSemesterByNameAndYear(
      term,
      assignment.class.academic_year.id,
    );
    if (!semester) {
      throw new NotFoundException('Không tìm thấy học kỳ tương ứng.');
    }

    const classStudent =
      await this.monitoringRepository.findActiveStudentInClass(
        studentId,
        classId,
      );
    if (!classStudent) {
      throw new ForbiddenException(
        'Học sinh không thuộc lớp chủ nhiệm của bạn.',
      );
    }

    const grades: StudentGradeWithDetail[] =
      await this.monitoringRepository.findStudentTermDetail(
        studentId,
        classId,
        semester.id,
      );

    const termSummary =
      await this.monitoringRepository.findStudentTermSummaryByClass(
        studentId,
        classId,
        semester.id,
      );

    const subjectsDetail: DetailSubjectGradeDto[] = grades.map((g) => {
      const evaluationType =
        g.gradebook.subject_assignment.subject.evaluation_type;
      const freqScores = g.frequent_scores.map((fs) => fs.score_value);
      const reqCount =
        g.gradebook.subject_assignment.subject.frequent_score_count;

      const paddedFreq: (number | RemarkResult | null)[] = [];
      for (let i = 0; i < reqCount; i++) {
        const raw = freqScores[i] ?? null;
        paddedFreq.push(
          evaluationType === EvaluationType.REMARK ? this._toRemark(raw) : raw,
        );
      }

      const disp = g.dispute as unknown as DisputeLike | null;

      const scoreDetail: ScoreDetailDto = {
        frequent: paddedFreq,
        midterm:
          evaluationType === EvaluationType.REMARK
            ? this._toRemark(g.score_midterm)
            : g.score_midterm,
        final:
          evaluationType === EvaluationType.REMARK
            ? this._toRemark(g.score_final)
            : g.score_final,
        average_score:
          evaluationType === EvaluationType.REMARK
            ? (g.remark_result ?? null)
            : g.average_score,
        updated_at: g.updated_at ? g.updated_at.toISOString() : '',
        is_disputed: disp !== null,
        student_grade_id: g.id,
        ...(disp
          ? {
              dispute_status: disp.status,
              dispute_reason: disp.reason,
              dispute_reply: disp.reply ?? null,
              gradebook_status: g.gradebook.status,
            }
          : {}),
      };

      return {
        subject_code: g.gradebook.subject_assignment.subject.subject_code,
        subject_name: g.gradebook.subject_assignment.subject.name,
        evaluation_type: evaluationType,
        semester_1:
          term === SemesterName.SEMESTER_1
            ? scoreDetail
            : this._buildEmptyScoreDetail(),
        semester_2:
          term === SemesterName.SEMESTER_2
            ? scoreDetail
            : this._buildEmptyScoreDetail(),
        yearly: { average_score: g.average_score },
      };
    });

    return {
      student_id: studentId,
      student_code: classStudent.student.student_code,
      full_name: classStudent.student.full_name,
      term,
      is_verified:
        (termSummary as unknown as TermSummaryLike)?.is_verified ?? false,
      subjects: subjectsDetail,
    };
  }

  async createDispute(
    userId: number,
    body: CreateDisputeDto,
  ): Promise<{ success: boolean; message: string }> {
    const { classId } = await this.teacherContextService.resolve(userId);

    const studentGrade =
      await this.monitoringRepository.findStudentGradeWithSemester(
        body.student_grade_id,
      );
    if (!studentGrade) {
      throw new NotFoundException('Bản ghi điểm không tồn tại.');
    }

    if (studentGrade.gradebook.subject_assignment.class_id !== classId) {
      throw new ForbiddenException('Điểm không thuộc lớp chủ nhiệm của bạn.');
    }

    const classStudent =
      await this.monitoringRepository.findActiveStudentInClass(
        studentGrade.student_id,
        classId,
      );
    if (!classStudent) {
      throw new ForbiddenException(
        'Học sinh không thuộc lớp chủ nhiệm của bạn.',
      );
    }

    const semesterId = studentGrade.gradebook.subject_assignment.semester.id;
    const termSummary =
      await this.monitoringRepository.findStudentTermSummaryByClass(
        studentGrade.student_id,
        classId,
        semesterId,
      );
    if ((termSummary as unknown as TermSummaryLike)?.is_verified) {
      throw new BadRequestException(
        'Kết quả học tập học kỳ đã được xác nhận, không thể gửi khiếu nại.',
      );
    }

    const existingDispute =
      await this.monitoringRepository.findDisputeByGradeId(
        body.student_grade_id,
      );
    if (existingDispute) {
      throw new ConflictException('Khiếu nại cho môn học này đã được tạo.');
    }

    const gradebookStatus = studentGrade.gradebook.status;
    if (gradebookStatus === GradebookStatus.APPROVED) {
      throw new BadRequestException(
        'Sổ điểm đã được duyệt, không thể gửi khiếu nại.',
      );
    }

    await this.monitoringRepository.createDispute(
      body.student_grade_id,
      body.reason,
    );

    this.logger.log(
      `[AUDIT] createDispute success | student_grade_id=${body.student_grade_id} | reason=${body.reason}`,
    );

    return {
      success: true,
      message: 'Đã gửi khiếu nại thành công tới Giáo viên bộ môn.',
    };
  }

  async verifyTerm(
    userId: number,
    body: VerifyTermDto,
  ): Promise<{ success: boolean; message: string }> {
    const { classId, assignment } =
      await this.teacherContextService.resolve(userId);

    const semester = await this.monitoringRepository.findSemesterByNameAndYear(
      body.term,
      assignment.class.academic_year.id,
    );
    if (!semester) {
      throw new NotFoundException('Không tìm thấy học kỳ tương ứng.');
    }

    const classStudent =
      await this.monitoringRepository.findActiveStudentInClass(
        body.student_id,
        classId,
      );
    if (!classStudent) {
      throw new ForbiddenException(
        'Học sinh không thuộc lớp chủ nhiệm của bạn.',
      );
    }

    const grades: StudentGradeWithDetail[] =
      await this.monitoringRepository.findStudentTermDetail(
        body.student_id,
        classId,
        semester.id,
      );

    if (grades.length === 0) {
      throw new BadRequestException(
        'Chưa có điểm số nào được ghi nhận cho học kỳ này.',
      );
    }

    const hasMissingGrade = grades.some((g) => {
      const evalType = g.gradebook.subject_assignment.subject.evaluation_type;
      return evalType === EvaluationType.SCORE
        ? g.average_score === null
        : g.remark_result === null;
    });
    if (hasMissingGrade) {
      throw new BadRequestException(
        'Không thể phê duyệt do chưa nhập đủ điểm tất cả các môn.',
      );
    }

    const hasPendingDispute = grades.some(
      (g) =>
        (g.dispute as unknown as DisputeLike | null)?.status ===
        DisputeStatus.PENDING,
    );
    if (hasPendingDispute) {
      throw new BadRequestException(
        'Không thể phê duyệt do vẫn còn khiếu nại đang chờ xử lý từ giáo viên bộ môn.',
      );
    }

    const subjectAssignments =
      await this.monitoringRepository.findSubjectAssignmentsByClassAndYear(
        classId,
        assignment.class.academic_year.id,
      );
    const subjectsList = this._buildUniqueSubjectsList(subjectAssignments);

    const studentGrades =
      await this.monitoringRepository.findStudentGradesForYear(
        body.student_id,
        classId,
        assignment.class.academic_year.id,
      );
    const studentSubjects = this._buildStudentSubjects(
      subjectsList,
      studentGrades,
    );

    const termKey =
      body.term === SemesterName.SEMESTER_1 ? 'semester_1' : 'semester_2';
    const totalAverage = this._calculateTermGpa(studentSubjects, termKey);
    const dbRank = this._evaluateTermRank(studentSubjects, termKey);

    await this.monitoringRepository.verifyTerm(
      body.student_id,
      classId,
      semester.id,
      totalAverage,
      dbRank,
    );

    this.logger.log(
      `[AUDIT] verifyTerm success | student_id=${body.student_id} | term=${body.term} | class_id=${classId} | gpa=${totalAverage} | rank=${dbRank}`,
    );

    const termLabel =
      body.term === SemesterName.SEMESTER_1 ? 'Học kỳ I' : 'Học kỳ II';
    return {
      success: true,
      message: `Đã xác nhận phê duyệt kết quả học tập kỳ ${termLabel} thành công.`,
    };
  }

  private async _buildAllMonitoringRows(
    userId: number,
    term: TermFilter,
  ): Promise<StudentMonitoringResponseDto> {
    const { classId, assignment } =
      await this.teacherContextService.resolve(userId);

    const subjectAssignments =
      await this.monitoringRepository.findSubjectAssignmentsByClassAndYear(
        classId,
        assignment.class.academic_year.id,
      );
    const subjectsList = this._buildUniqueSubjectsList(subjectAssignments);

    const studentsData =
      await this.monitoringRepository.findMonitoringData(classId);
    const allRows = this._buildMonitoringRows(studentsData, subjectsList);

    const { filtered, counts } = this._filterByTab(allRows, 'ALL', term);

    return {
      class_id: classId,
      class_name: assignment.class.name,
      page_no: 1,
      page_size: filtered.length,
      total: filtered.length,
      total_pages: 1,
      tab_counts: counts,
      students: filtered,
    };
  }

  async exportMonitoringExcel(
    userId: number,
    query?: ExportMonitoringQueryDto,
  ): Promise<ExcelExportResult> {
    const { teacher, assignment, classId } =
      await this.teacherContextService.resolve(userId);

    const termOption = query?.term ?? 'ALL';
    const includeSubjects = query?.include_subjects ?? false;
    const termFilter: TermFilter = termOption === 'ALL' ? 'YEARLY' : termOption;

    const gridData = await this._buildAllMonitoringRows(userId, termFilter);

    const detailedGradesMap = await this._buildDetailedGradesMap(
      classId,
      assignment.class.academic_year.id,
      termOption,
      includeSubjects,
    );

    const buffer = await buildMonitoringExcel(
      gridData,
      teacher.full_name,
      assignment.class.academic_year.name,
      termOption,
      includeSubjects,
      detailedGradesMap,
    );

    return {
      buffer,
      filename: monitoringSummaryFilename(
        assignment.class.academic_year.name,
        assignment.class.name,
        termOption,
      ),
    };
  }

  private _buildDetailedGradeRow(
    sg: {
      student: {
        id: number;
        student_code: string;
        full_name: string;
        student_grades: {
          frequent_scores: { score_value: number | null }[];
          score_midterm: number | null;
          score_final: number | null;
          average_score: number | null;
          remark_result: RemarkResult | null;
        }[];
      };
    },
    evaluationType: EvaluationType,
    reqCount: number,
  ): ExcelDetailedGradeRow {
    const grade = sg.student.student_grades[0] || null;
    const freqScores = grade?.frequent_scores.map((f) => f.score_value) ?? [];
    const isRemark = evaluationType === EvaluationType.REMARK;

    const paddedFreq: (number | RemarkResult | null)[] = [];
    for (let i = 0; i < reqCount; i++) {
      const raw = freqScores[i] ?? null;
      paddedFreq.push(isRemark ? this._toRemark(raw) : raw);
    }

    return {
      student_id: sg.student.id,
      student_code: sg.student.student_code,
      full_name: sg.student.full_name,
      frequent: paddedFreq,
      midterm: isRemark
        ? this._toRemark(grade?.score_midterm ?? null)
        : (grade?.score_midterm ?? null),
      final: isRemark
        ? this._toRemark(grade?.score_final ?? null)
        : (grade?.score_final ?? null),
      average: isRemark
        ? (grade?.remark_result ?? null)
        : (grade?.average_score ?? null),
    };
  }

  private async _buildDetailedGradesMap(
    classId: number,
    academicYearId: number,
    termOption: SemesterName | 'ALL',
    includeSubjects: boolean,
  ): Promise<Map<string, ExcelDetailedGradeRow[]>> {
    const map = new Map<string, ExcelDetailedGradeRow[]>();
    if (!includeSubjects || termOption === 'ALL') return map;

    const semester = await this.monitoringRepository.findSemesterByNameAndYear(
      termOption,
      academicYearId,
    );
    if (!semester) return map;

    const assignments =
      await this.monitoringRepository.findSubjectAssignmentsByClassAndSemester(
        classId,
        semester.id,
      );

    const gradebooks = await Promise.all(
      assignments.map((sa) =>
        this.monitoringRepository.findGradebookBySubjectAssignment(sa.id),
      ),
    );

    const gradebookPairs = assignments
      .map((sa, idx) => ({ sa, gradebook: gradebooks[idx] }))
      .filter((pair) => pair.gradebook !== null);

    const allStudents = await Promise.all(
      gradebookPairs.map((pair) =>
        this.monitoringRepository.findActiveStudentsWithGrades(
          classId,
          pair.gradebook!.id,
        ),
      ),
    );

    gradebookPairs.forEach((pair, idx) => {
      const rows = allStudents[idx].map((sg) =>
        this._buildDetailedGradeRow(
          sg,
          pair.sa.subject.evaluation_type,
          pair.sa.subject.frequent_score_count,
        ),
      );
      map.set(pair.sa.subject.subject_code, rows);
    });

    return map;
  }

  async respondToDispute(
    userId: number,
    disputeId: number,
    body: RespondDisputeDto,
  ): Promise<{ success: boolean; message: string }> {
    const teacher =
      await this.teacherContextService.teacherHelper.resolveActiveTeacher(
        userId,
      );

    const dispute = await this.monitoringRepository.findDisputeById(disputeId);
    if (!dispute) {
      throw new NotFoundException('Khiếu nại không tồn tại.');
    }

    const assignment = dispute.student_grade.gradebook.subject_assignment;
    if (assignment.teacher_id !== teacher.id) {
      throw new ForbiddenException(
        'Bạn không có quyền từ chối khiếu nại của môn học này.',
      );
    }

    if (dispute.status !== DisputeStatus.PENDING) {
      throw new BadRequestException(
        'Chỉ có thể từ chối khiếu nại đang ở trạng thái PENDING.',
      );
    }

    try {
      await this.monitoringRepository.updateDispute(
        disputeId,
        {
          status: DisputeStatus.REJECTED,
          reply: body.reply,
          replied_at: new Date(),
        },
        { status: DisputeStatus.PENDING },
      );
    } catch {
      throw new BadRequestException(
        'Khiếu nại đã được xử lý bởi người khác. Vui lòng tải lại trang.',
      );
    }

    this.logger.log(
      `[AUDIT] respondToDispute success | dispute_id=${disputeId} | teacher_id=${teacher.id} | status=REJECTED`,
    );

    return { success: true, message: 'Đã từ chối khiếu nại thành công.' };
  }

  async getMonitoringSubjects(
    userId: number,
    classId: number,
  ): Promise<{ subject_code: string; subject_name: string }[]> {
    const { assignment } = await this.teacherContextService.resolve(userId);

    if (classId !== assignment.class.id) {
      throw new ForbiddenException('Lớp không phải lớp chủ nhiệm của bạn.');
    }

    const subjectAssignments =
      await this.monitoringRepository.findSubjectAssignmentsByClassAndYear(
        classId,
        assignment.class.academic_year.id,
      );

    const map = new Map<
      string,
      { subject_code: string; subject_name: string }
    >();
    for (const sa of subjectAssignments) {
      map.set(sa.subject.subject_code, {
        subject_code: sa.subject.subject_code,
        subject_name: sa.subject.name,
      });
    }
    return Array.from(map.values());
  }
}
