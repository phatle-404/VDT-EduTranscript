import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma, EvaluationType } from '@prisma/client';
import {
  StudentPortalRepository,
  StudentGradeRow,
} from '../repositories/student-portal.repository';
import {
  UpdateProfileDto,
  StudentProfileResponseDto,
  TranscriptResponseDto,
  TranscriptSubjectDto,
  TranscriptYearSummaryDto,
} from '../dtos/student-portal.dto';
import {
  encrypt,
  decrypt,
  hashBlindIndex,
  normalizePhone,
} from '../common/utils/crypto.util';
import { successResponse } from '../common/utils/response.util';

interface SubjectTranscriptAccumulator {
  subject_id: number;
  subject_name: string;
  subject_code: string;
  evaluation_type: EvaluationType;
  midterm1: number | null;
  final1: number | null;
  midterm2: number | null;
  final2: number | null;
  remark1: string | null;
  remark2: string | null;
  average1: number | null;
  average2: number | null;
}

@Injectable()
export class StudentPortalService {
  private readonly logger = new Logger(StudentPortalService.name);

  constructor(
    private readonly studentPortalRepository: StudentPortalRepository,
  ) {}

  async getProfile(userId: number): Promise<StudentProfileResponseDto> {
    this.logger.log(`[AUDIT] getProfile | user_id=${userId}`);

    const student =
      await this.studentPortalRepository.findStudentProfile(userId);

    if (!student) {
      this.logger.warn(
        `[AUDIT] getProfile failed | user_id=${userId} | reason=student not found`,
      );
      throw new NotFoundException('Không tìm thấy thông tin học sinh');
    }

    const activeClass = student.class_students?.[0] ?? null;

    const result: StudentProfileResponseDto = {
      id: student.id,
      student_code: student.student_code,
      full_name: student.full_name,
      phone: student.phone ? decrypt(student.phone) : null,
      national_id: student.national_id ? decrypt(student.national_id) : null,
      gender: student.gender,
      ethnicity: student.ethnicity as any,
      status: student.status as any,
      date_of_birth: student.date_of_birth,
      parent_name: student.parent_name,
      parent_phone: student.parent_phone
        ? decrypt(student.parent_phone)
        : null,
      avatar: student.avatar?.image_url ?? null,
      address: student.addresses?.[0]?.street ?? null,
      province_code: student.addresses?.[0]?.province_code ?? null,
      ward_code: student.addresses?.[0]?.ward_code ?? null,
      province: student.addresses?.[0]?.province?.name ?? null,
      ward: student.addresses?.[0]?.ward?.name ?? null,
      username: student.user?.username ?? null,
      class: activeClass
        ? {
            id: activeClass.class.id,
            class_code: activeClass.class.class_code,
            name: activeClass.class.name,
            grade_level: activeClass.class.grade_level,
          }
        : null,
      academic_year: activeClass
        ? {
            id: activeClass.class.academic_year.id,
            name: activeClass.class.academic_year.name,
          }
        : null,
    };

    this.logger.log(
      `[AUDIT] getProfile success | user_id=${userId} | student_id=${student.id}`,
    );
    return result;
  }

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<{ message: string }> {
    this.logger.log(
      `[AUDIT] updateProfile | user_id=${userId} | fields=${Object.keys(dto).join(',')}`,
    );

    const student =
      await this.studentPortalRepository.findStudentByUserId(userId);

    if (!student) {
      this.logger.warn(
        `[AUDIT] updateProfile failed | user_id=${userId} | reason=student not found`,
      );
      throw new NotFoundException('Không tìm thấy thông tin học sinh');
    }

    const studentUpdateData: Prisma.StudentUpdateInput = {};

    if (dto.phone !== undefined) {
      const normalized = normalizePhone(dto.phone);
      if (dto.phone && !normalized) {
        throw new InternalServerErrorException(
          'Số điện thoại không hợp lệ',
        );
      }
      studentUpdateData.phone = normalized ? encrypt(normalized) : null;
      studentUpdateData.phone_hash = normalized
        ? hashBlindIndex(normalized)
        : null;
    }

    if (dto.parentName !== undefined) {
      studentUpdateData.parent_name = dto.parentName || null;
    }

    if (dto.parentContact !== undefined) {
      const normalized = normalizePhone(dto.parentContact);
      if (dto.parentContact && !normalized) {
        throw new InternalServerErrorException(
          'Số điện thoại phụ huynh không hợp lệ',
        );
      }
      studentUpdateData.parent_phone = normalized
        ? encrypt(normalized)
        : null;
      studentUpdateData.parent_phone_hash = normalized
        ? hashBlindIndex(normalized)
        : null;
    }

    try {
      if (Object.keys(studentUpdateData).length > 0) {
        await this.studentPortalRepository.updateStudent(
          student.id,
          studentUpdateData,
        );
      }

      // Resolve which address fields to use (new street/provinceCode/wardCode or legacy address)
      const street =
        dto.street !== undefined
          ? dto.street?.trim() || null
          : dto.address !== undefined
            ? dto.address?.trim() || null
            : undefined;
      const provinceCode = dto.provinceCode !== undefined ? dto.provinceCode : undefined;
      const wardCode = dto.wardCode !== undefined ? dto.wardCode : undefined;

      if (street !== undefined) {
        await this.studentPortalRepository.upsertPermanentAddress(
          student.id,
          street,
          provinceCode ?? '',
          wardCode ?? '',
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const stack = err instanceof Error ? err.stack : undefined;
      this.logger.error(
        `[AUDIT] updateProfile DB error | user_id=${userId} | ${message}`,
        stack,
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi cập nhật thông tin',
      );
    }

    this.logger.log(
      `[AUDIT] updateProfile success | user_id=${userId} | student_id=${student.id}`,
    );
    return { message: 'Cập nhật thông tin thành công' };
  }

  async getTranscripts(
    userId: number,
    schoolYearId?: number,
  ): Promise<TranscriptResponseDto> {
    this.logger.log(
      `[AUDIT] getTranscripts | user_id=${userId} | schoolYearId=${schoolYearId ?? 'current'}`,
    );

    const student =
      await this.studentPortalRepository.findStudentByUserId(userId);

    if (!student) {
      this.logger.warn(
        `[AUDIT] getTranscripts failed | user_id=${userId} | reason=student not found`,
      );
      throw new NotFoundException('Không tìm thấy thông tin học sinh');
    }

    const activeClassStudent =
      await this.studentPortalRepository.findActiveClassStudent(student.id);

    if (!activeClassStudent) {
      this.logger.warn(
        `[AUDIT] getTranscripts failed | user_id=${userId} | reason=no active class`,
      );
      throw new NotFoundException('Học sinh chưa được phân lớp');
    }

    const classId = activeClassStudent.class_id;
    const academicYearId =
      schoolYearId ?? activeClassStudent.class.academic_year.id;
    const academicYearName = activeClassStudent.class.academic_year.name;

    const grades = await this.studentPortalRepository.findStudentGrades(
      student.id,
      academicYearId,
    );

    const subjectMap = new Map<number, SubjectTranscriptAccumulator>();

    for (const grade of grades) {
      const sa = grade.gradebook.subject_assignment;
      const subjectId = sa.subject.id;
      const semesterName = sa.semester.name;

      if (!subjectMap.has(subjectId)) {
        subjectMap.set(subjectId, {
          subject_id: subjectId,
          subject_name: sa.subject.name,
          subject_code: sa.subject.subject_code,
          evaluation_type: sa.subject.evaluation_type,
          midterm1: null,
          final1: null,
          midterm2: null,
          final2: null,
          remark1: null,
          remark2: null,
          average1: null,
          average2: null,
        });
      }

      const acc = subjectMap.get(subjectId)!;

      if (semesterName === 'SEMESTER_1') {
        acc.midterm1 = grade.score_midterm;
        acc.final1 = grade.score_final;
        acc.average1 = grade.average_score;
        if (sa.subject.evaluation_type === 'REMARK') {
          acc.remark1 = grade.remark;
        }
      } else if (semesterName === 'SEMESTER_2') {
        acc.midterm2 = grade.score_midterm;
        acc.final2 = grade.score_final;
        acc.average2 = grade.average_score;
        if (sa.subject.evaluation_type === 'REMARK') {
          acc.remark2 = grade.remark;
        }
      }
    }

    const subjects: TranscriptSubjectDto[] = Array.from(
      subjectMap.values(),
    ).map((acc) => {
      if (acc.evaluation_type === 'REMARK') {
        return {
          subject_name: acc.subject_name,
          subject_code: acc.subject_code,
          evaluation_type: acc.evaluation_type,
          midterm1: null,
          final1: null,
          midterm2: null,
          final2: null,
          overallGrade: null,
          overallRemark: acc.remark2 ?? acc.remark1 ?? null,
        };
      }

      const scores = [acc.midterm1, acc.final1, acc.midterm2, acc.final2].filter(
        (s): s is number => s !== null,
      );
      const overallGrade =
        scores.length > 0
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) /
            10
          : null;

      return {
        subject_name: acc.subject_name,
        subject_code: acc.subject_code,
        evaluation_type: acc.evaluation_type,
        midterm1: acc.midterm1,
        final1: acc.final1,
        midterm2: acc.midterm2,
        final2: acc.final2,
        overallGrade,
        overallRemark: null,
      };
    });

    const yearSummary =
      await this.studentPortalRepository.findStudentYearSummary(
        student.id,
        classId,
        academicYearId,
      );

    const summary: TranscriptYearSummaryDto = {
      gpa: yearSummary?.year_average ?? null,
      conduct: (yearSummary?.academic_rank as any) ?? null,
      academicRanking: null,
    };

    this.logger.log(
      `[AUDIT] getTranscripts success | user_id=${userId} | subjects=${subjects.length}`,
    );

    return {
      academicYearId,
      academicYearName,
      className: activeClassStudent.class.name,
      gradeLevel: activeClassStudent.class.grade_level,
      subjects,
      yearSummary: summary,
    };
  }
}
