import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  TeacherBookRepository,
  ClassStudentRow,
} from '../repositories/teacher-book.repository';
import { AddressRepository } from '../repositories/address.repository';
import { UserRepository } from '../repositories/user.repository';
import {
  HomeroomClassResponseDto,
  GetStudentsQueryDto,
  StudentInClassResponseDto,
  GetStudentsResponseDto,
  CreateStudentDto,
  CreateStudentResponseDto,
  ExportTemplateQueryDto,
  ImportStudentsResponseDto,
  FailedRowDto,
  StudentDetailResponseDto,
  UpdateStudentDto,
} from '../dtos/teacher-book.dto';
import * as crypto from 'crypto';
import {
  encrypt,
  decrypt,
  hashBlindIndex,
  normalizePhone,
  normalizeNationalId,
} from '../common/utils/crypto.util';
import {
  buildExcelTemplate,
  ExistingStudentTemplateData,
  parseExcelBuffer,
} from '../common/utils/excel.util';
import { MAX_IMPORT_ROWS } from '../common/constants';

@Injectable()
export class TeacherBookService {
  private readonly logger = new Logger(TeacherBookService.name);
  private readonly idempotencyCache = new Map<
    string,
    CreateStudentResponseDto
  >();
  private readonly importFileHashCache = new Set<string>();

  constructor(
    private readonly teacherBookRepository: TeacherBookRepository,
    private readonly userRepository: UserRepository,
    private readonly addressRepository: AddressRepository,
    private readonly prisma: PrismaService,
  ) {}

  async getHomeroomClass(userId: number): Promise<HomeroomClassResponseDto> {
    this.logger.log(
      `[AUDIT] Bắt đầu xử lý lấy lớp chủ nhiệm cho user_id: ${userId}`,
    );

    // 1. Resolve teacher profile from userId
    const teacher =
      await this.teacherBookRepository.findTeacherByUserId(userId);
    if (!teacher) {
      this.logger.warn(
        `[AUDIT] Không tìm thấy hồ sơ giáo viên cho user_id: ${userId}`,
      );
      throw new NotFoundException('Không tìm thấy hồ sơ giáo viên của bạn');
    }
    if (!teacher.user?.is_active) {
      this.logger.warn(
        `[AUDIT] Tài khoản giáo viên đã bị vô hiệu hóa cho user_id: ${userId}`,
      );
      throw new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá');
    }

    // 2. Fetch active assignments
    const assignments =
      await this.teacherBookRepository.findActiveHomeroomAssignments(
        teacher.id,
      );

    if (assignments.length === 0) {
      this.logger.warn(
        `[AUDIT] Giáo viên teacher_id=${teacher.id} chưa được giao lớp chủ nhiệm`,
      );
      throw new NotFoundException('Bạn chưa được giao lớp chủ nhiệm');
    }

    if (assignments.length > 1) {
      this.logger.error(
        `[AUDIT] [LỖI DỮ LIỆU] Giáo viên teacher_id=${teacher.id} có ${assignments.length} lớp chủ nhiệm hoạt động cùng lúc`,
      );
      throw new ConflictException(
        'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
      );
    }

    const assignment = assignments[0];
    this.logger.log(
      `[AUDIT] Giáo viên teacher_id=${teacher.id} có lớp chủ nhiệm class_id=${assignment.class.id}`,
    );

    return {
      homeroom_assignment_id: assignment.id,
      teacher_id: teacher.id,
      class_id: assignment.class.id,
      class_code: assignment.class.class_code,
      class_name: assignment.class.name,
      grade_level: assignment.class.grade_level,
      semester_id: assignment.semester.id,
      semester_name: assignment.semester.name,
      academic_year_id: assignment.semester.academic_year.id,
      academic_year_name: assignment.semester.academic_year.name,
      effective_date: assignment.effective_date,
      end_date: assignment.end_date,
    };
  }

  /**
   * Fetch paginated list of students in the active homeroom class of the logged-in teacher.
   * Performs validation on teacher profile, active homeroom status, and paginated boundaries.
   */
  async getStudents(
    userId: number,
    query: GetStudentsQueryDto,
  ): Promise<GetStudentsResponseDto> {
    const start = Date.now();

    this.logger.log(
      `[AUDIT] getStudents | user_id=${userId} | query=${JSON.stringify(query)}`,
    );

    // 1. Resolve teacher profile from userId
    const teacher =
      await this.teacherBookRepository.findTeacherByUserId(userId);
    if (!teacher) {
      this.logger.warn(`[AUDIT] Teacher profile not found | user_id=${userId}`);
      throw new NotFoundException('Không tìm thấy hồ sơ giáo viên của bạn');
    }
    if (!teacher.user?.is_active) {
      this.logger.warn(`[AUDIT] Teacher account disabled | user_id=${userId}`);
      throw new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá');
    }

    // 2. Fetch active assignments
    const assignments =
      await this.teacherBookRepository.findActiveHomeroomAssignments(
        teacher.id,
      );

    if (assignments.length === 0) {
      this.logger.warn(
        `[AUDIT] No active homeroom assignment | teacher_id=${teacher.id}`,
      );
      throw new NotFoundException('Bạn chưa được giao lớp chủ nhiệm');
    }
    if (assignments.length > 1) {
      this.logger.error(
        `[AUDIT][DATA_INTEGRITY] Multiple active assignments | teacher_id=${teacher.id} | count=${assignments.length}`,
      );
      throw new ConflictException(
        'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
      );
    }

    const assignment = assignments[0];
    const classId = assignment.class.id;

    this.logger.log(
      `[AUDIT] Resolved class | teacher_id=${teacher.id} | class_id=${classId}`,
    );

    // 3. Query students
    let students: ClassStudentRow[];
    let total: number;
    let count_active: number;
    let count_transferred: number;
    let count_withdrawn: number;

    try {
      ({ students, total, count_active, count_transferred, count_withdrawn } =
        await this.teacherBookRepository.findStudentsByClassId(classId, query));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const stack = err instanceof Error ? err.stack : undefined;
      this.logger.error(
        `[AUDIT] DB error on findStudentsByClassId | class_id=${classId} | ${message}`,
        stack,
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi truy vấn danh sách học sinh',
      );
    }

    if (total === 0) {
      this.logger.warn(
        `[AUDIT] No students found in class_id=${classId} with applied filters`,
      );
    }

    // 4. Pagination meta
    const pageSize = query.page_size!;
    const pageNo = query.page_no!;
    const totalPages = total === 0 ? 1 : Math.ceil(total / pageSize);

    if (pageNo > totalPages) {
      this.logger.warn(
        `[AUDIT] page_no out of range | page_no=${pageNo} | total_pages=${totalPages}`,
      );
      throw new BadRequestException(
        `page_no không hợp lệ, tổng số trang hiện tại là ${totalPages}`,
      );
    }

    // 5. Map to response
    const result: StudentInClassResponseDto[] = students.map((cs) => ({
      class_student_id: cs.id,
      student_id: cs.student.id,
      student_code: cs.student.student_code,
      full_name: cs.student.full_name,
      gender: cs.student.gender,
      date_of_birth: cs.student.date_of_birth,
      ethnicity: cs.student.ethnicity,
      class_student_status: cs.status,
      parent_name: cs.student.parent_name,
      parent_phone: decrypt(cs.student.parent_phone),
      image_url: cs.student.image_url,
      enrolled_date: cs.enrolled_date,
      end_date: cs.end_date,
    }));

    this.logger.log(
      `[AUDIT] getStudents complete | class_id=${classId} | total=${total} | returned=${
        result.length
      } | elapsed=${Date.now() - start}ms`,
    );

    return {
      class_id: classId,
      class_name: assignment.class.name,
      page_no: pageNo,
      page_size: pageSize,
      total,
      total_pages: totalPages,
      count_active,
      count_transferred,
      count_withdrawn,
      students: result,
    };
  }

  private generateRandomString(length: number, charset: string): string {
    let result = '';
    const charactersLength = charset.length;
    for (let i = 0; i < length; i++) {
      result += charset.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
  }

  private generatePassword(): string {
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    const specials = '!@#$%^&*';
    return (
      this.generateRandomString(4, letters) +
      this.generateRandomString(4, numbers) +
      this.generateRandomString(1, specials)
    );
  }

  private generateUsername(): string {
    const letters = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    return (
      this.generateRandomString(4, letters) +
      this.generateRandomString(4, numbers)
    );
  }

  private async _resolveTeacherContext(userId: number) {
    const teacher =
      await this.teacherBookRepository.findTeacherByUserId(userId);
    if (!teacher || !teacher.user?.is_active) {
      throw new ForbiddenException(
        'Tài khoản giáo viên không hợp lệ hoặc đã bị vô hiệu hóa',
      );
    }
    const assignments =
      await this.teacherBookRepository.findActiveHomeroomAssignments(
        teacher.id,
      );
    if (assignments.length !== 1) {
      throw new ConflictException(
        'Giáo viên phải có chính xác 1 lớp chủ nhiệm đang hoạt động',
      );
    }
    const assignment = assignments[0];
    const classId = assignment.class.id;
    const academicYearStart = assignment.class.academic_year.name
      .split('-')[0]
      .slice(-2);
    const gradeMatch = assignment.class.grade_level.match(/\d+/);
    const gradeLevelNumber = gradeMatch ? gradeMatch[0].padStart(2, '0') : '00';

    const codePrefix = `${academicYearStart}${gradeLevelNumber}`;

    return {
      teacher,
      assignment,
      classId,
      codePrefix,
    };
  }

  private async _runAddStudentTransaction(
    classId: number,
    codePrefix: string,
    dto: CreateStudentDto,
  ) {
    dto.national_id = normalizeNationalId(dto.national_id) || undefined;
    dto.phone = normalizePhone(dto.phone) || undefined;
    dto.parent_phone = normalizePhone(dto.parent_phone) || undefined;

    if (dto.national_id) {
      const nationalIdHash = hashBlindIndex(dto.national_id);
      const existingStudent =
        await this.teacherBookRepository.findStudentByNationalId(
          nationalIdHash!,
        );
      if (existingStudent) {
        throw new ConflictException(
          'Học sinh có số CCCD này đã tồn tại trên hệ thống',
        );
      }
    }

    return this.teacherBookRepository.transaction(async (tx) => {
      await this.teacherBookRepository.lockClassById(classId, tx);

      const lastCode =
        await this.teacherBookRepository.findLastStudentCodeByPrefix(
          codePrefix,
          tx,
        );

      let nextNumber = 1;
      if (lastCode) {
        const lastNumber = parseInt(lastCode.substring(codePrefix.length), 10);
        if (!isNaN(lastNumber)) {
          nextNumber = lastNumber + 1;
        }
      }
      const studentCode = `${codePrefix}${nextNumber.toString().padStart(5, '0')}`;

      let username = '';
      for (let i = 0; i < 5; i++) {
        username = this.generateUsername();
        const existing = await this.userRepository.findUserByUsername(
          username,
          tx,
        );
        if (!existing) break;
        if (i === 4)
          throw new InternalServerErrorException(
            'Không thể tạo username độc nhất',
          );
      }

      const passwordPlain = this.generatePassword();
      const passwordHash = await bcrypt.hash(passwordPlain, 10);

      const user = await this.userRepository.createUser(
        {
          username,
          password_hash: passwordHash,
          full_name: dto.full_name,
          role: 'STUDENT',
          is_active: true,
        },
        tx,
      );

      const student = await this.teacherBookRepository.createStudent(
        {
          user_id: user.id,
          student_code: studentCode,
          full_name: dto.full_name,
          gender: dto.gender,
          date_of_birth: dto.date_of_birth,
          ethnicity: dto.ethnicity,
          phone: dto.phone ? encrypt(dto.phone) : null,
          national_id: dto.national_id ? encrypt(dto.national_id) : null,
          parent_name: dto.parent_name,
          parent_phone: dto.parent_phone ? encrypt(dto.parent_phone) : null,
          national_id_hash: dto.national_id
            ? hashBlindIndex(dto.national_id)
            : null,
          phone_hash: dto.phone ? hashBlindIndex(dto.phone) : null,
          parent_phone_hash: dto.parent_phone
            ? hashBlindIndex(dto.parent_phone)
            : null,
          status: 'ACTIVE',
        },
        tx,
      );

      // 2. Tạo bản ghi Address sau khi đã có student.id
      if (dto.province_code || dto.ward_code || dto.street) {
        await this.teacherBookRepository.createAddress(
          {
            student_id: student.id, // Truyền student_id vào đây để liên kết (Thực thể yếu)
            province_code: dto.province_code || '',
            ward_code: dto.ward_code || null,
            street: dto.street || null,
            address_type: 'PERMANENT',
          },
          tx,
        );
      }

      const classStudent = await this.teacherBookRepository.createClassStudent(
        {
          class_id: classId,
          student_id: student.id,
          status: 'ACTIVE',
          enrolled_date: new Date(),
        },
        tx,
      );

      return {
        class_student_id: classStudent.id,
        student_id: student.id,
        student_code: student.student_code,
        full_name: student.full_name,
        username: user.username,
        password_hint: passwordPlain,
      };
    });
  }

  async addStudent(
    userId: number,
    dto: CreateStudentDto,
    idempotencyKey?: string,
  ): Promise<CreateStudentResponseDto> {
    if (idempotencyKey && this.idempotencyCache.has(idempotencyKey)) {
      return this.idempotencyCache.get(idempotencyKey)!;
    }

    const start = Date.now();
    this.logger.log(`[AUDIT] addStudent | user_id=${userId}`);

    const { classId, codePrefix } = await this._resolveTeacherContext(userId);

    const result = await this._runAddStudentTransaction(
      classId,
      codePrefix,
      dto,
    );

    const responseDto: CreateStudentResponseDto = {
      message: 'Thêm học sinh mới và khởi tạo tài khoản thành công.',
      data: result,
    };

    if (idempotencyKey) {
      this.idempotencyCache.set(idempotencyKey, responseDto);
      setTimeout(
        () => this.idempotencyCache.delete(idempotencyKey),
        24 * 60 * 60 * 1000,
      );
    }

    this.logger.log(
      `[AUDIT] addStudent complete | elapsed=${Date.now() - start}ms`,
    );
    return responseDto;
  }

  // ---------------------------------------------------------------------------
  // Export Excel template
  // ---------------------------------------------------------------------------

  /**
   * Build and return an Excel template buffer for student import.
   * All optional columns are included by default.
   * Pass `exclude` query param (comma-separated column keys) to remove optional columns.
   */
  async exportStudentTemplate(
    userId: number,
    query: ExportTemplateQueryDto,
  ): Promise<Buffer> {
    this.logger.log(`[AUDIT] exportStudentTemplate | user_id=${userId}`);

    const teacher =
      await this.teacherBookRepository.findTeacherByUserId(userId);
    if (!teacher || !teacher.user?.is_active) {
      throw new ForbiddenException(
        'Tài khoản giáo viên không hợp lệ hoặc đã bị vô hiệu hóa',
      );
    }

    const excludedOptionals = query.exclude
      ? query.exclude
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
      : [];

    const assignments =
      await this.teacherBookRepository.findActiveHomeroomAssignments(
        teacher.id,
      );
    let className = '10A1';
    let academicYearName = '2025-2026';
    let classId = 0;

    if (assignments.length > 0) {
      className = assignments[0].class.name;
      academicYearName = assignments[0].semester.academic_year.name;
      classId = assignments[0].class.id;
    }

    // Query active class students with address relations
    let mappedStudents: ExistingStudentTemplateData[] = [];

    if (classId > 0) {
      const classStudents =
        await this.teacherBookRepository.findActiveClassStudentsForExport(
          classId,
        );

      mappedStudents = classStudents.map((cs) => {
        const s = cs.student;

        const address = s.addresses?.[0] || null;

        return {
          student_code: s.student_code,
          full_name: s.full_name,
          gender: s.gender,
          date_of_birth: s.date_of_birth,
          ethnicity: s.ethnicity,
          phone: decrypt(s.phone) ?? undefined,
          national_id: decrypt(s.national_id) ?? undefined,

          province_code: address?.province_code ?? '',
          ward_code: address?.ward_code ?? '',
          province: address?.province,
          ward: address?.ward?.full_name
            ? { full_name: address.ward.full_name }
            : null,
          street: address?.street ?? '',

          parent_name: s.parent_name ?? '',
          parent_phone: decrypt(s.parent_phone) ?? undefined,
        };
      });
    }

    const provinces = await this.addressRepository.getAllProvinces();
    const wards = await this.addressRepository.getAllWards();

    return buildExcelTemplate(
      excludedOptionals,
      className,
      academicYearName,
      mappedStudents,
      provinces,
      wards,
    );
  }

  // ---------------------------------------------------------------------------
  // Import students from Excel
  // ---------------------------------------------------------------------------

  /**
   * Import students from an uploaded .xlsx buffer.
   * Processes rows sequentially (not in parallel) to avoid deadlocks from
   * the SELECT ... FOR UPDATE row lock inside addStudent's transaction.
   */
  async importStudents(
    userId: number,
    fileBuffer: Buffer,
    importMode: 'CREATE' | 'UPDATE' = 'CREATE',
  ): Promise<ImportStudentsResponseDto> {
    const start = Date.now();
    this.logger.log(
      `[AUDIT] importStudents | user_id=${userId} | mode=${importMode}`,
    );

    const fileHash = crypto
      .createHash('sha256')
      .update(fileBuffer)
      .digest('hex');

    if (this.importFileHashCache.has(fileHash)) {
      throw new BadRequestException(
        'File Excel đang được xử lý hoặc đã được nhập thành công cách đây ít phút. Vui lòng không gửi yêu cầu trùng lặp.',
      );
    }

    this.importFileHashCache.add(fileHash);
    setTimeout(() => {
      this.importFileHashCache.delete(fileHash);
    }, 120000);

    const teacher =
      await this.teacherBookRepository.findTeacherByUserId(userId);
    if (!teacher || !teacher.user?.is_active) {
      throw new ForbiddenException(
        'Tài khoản giáo viên không hợp lệ hoặc đã bị vô hiệu hóa',
      );
    }

    // Parse Excel file (Fix C1 / expectedHeaders removed)
    const parseResult = await parseExcelBuffer(fileBuffer, this.prisma);
    const { className, academicYearName, rows: parsedRows } = parseResult;

    if (parsedRows.length > MAX_IMPORT_ROWS) {
      throw new BadRequestException(
        `File vượt quá giới hạn ${MAX_IMPORT_ROWS} học sinh mỗi lần import`,
      );
    }

    // Find or create AcademicYear (with its semesters: SEMESTER_1, SEMESTER_2)
    let academicYear =
      await this.teacherBookRepository.findAcademicYearByName(academicYearName);

    if (!academicYear) {
      const yearParts = academicYearName.split('-');
      const startYear = parseInt(yearParts[0].trim(), 10);
      const endYear = parseInt(yearParts[1].trim(), 10);
      if (isNaN(startYear) || isNaN(endYear)) {
        throw new BadRequestException(
          `Niên khóa "${academicYearName}" không đúng định dạng YYYY-YYYY`,
        );
      }
      academicYear = await this.teacherBookRepository.createAcademicYear({
        name: academicYearName,
        start_year: startYear,
        end_year: endYear,
      });
    }

    // Find or create Class
    const startYearTwoDigits = String(academicYear.start_year).slice(-2);
    const endYearTwoDigits = String(academicYear.end_year).slice(-2);
    const classCode = `${className.toUpperCase()}-${startYearTwoDigits}${endYearTwoDigits}`;

    let classRecord =
      await this.teacherBookRepository.findClassByCode(classCode);

    if (!classRecord) {
      let gradeLevel: 'GRADE_10' | 'GRADE_11' | 'GRADE_12' = 'GRADE_10';
      if (className.includes('11')) {
        gradeLevel = 'GRADE_11';
      } else if (className.includes('12')) {
        gradeLevel = 'GRADE_12';
      }
      classRecord = await this.teacherBookRepository.createClass({
        class_code: classCode,
        name: className,
        grade_level: gradeLevel,
        academic_year_id: academicYear.id,
      });
    }

    const classId = classRecord.id;

    // Find or create HomeroomAssignment for this teacher, class, and SEMESTER_1 of that AcademicYear
    const semester1 = academicYear.semesters.find(
      (s) => s.name === 'SEMESTER_1',
    );
    if (!semester1) {
      throw new InternalServerErrorException(
        'Không tìm thấy học kỳ 1 của niên khóa này',
      );
    }

    const existingAssignment =
      await this.teacherBookRepository.findHomeroomAssignment({
        teacher_id: teacher.id,
        class_id: classId,
        semester_id: semester1.id,
      });

    if (!existingAssignment) {
      await this.teacherBookRepository.createHomeroomAssignment({
        teacher_id: teacher.id,
        class_id: classId,
        semester_id: semester1.id,
        created_by_user_id: userId,
        effective_date: new Date(),
      });
    }

    // Generate student code prefix
    const academicYearStart = academicYear.name.split('-')[0].slice(-2);
    const gradeMatch = classRecord.grade_level.match(/\d+/);
    const gradeLevelNumber = gradeMatch ? gradeMatch[0].padStart(2, '0') : '00';
    const codePrefix = `${academicYearStart}${gradeLevelNumber}`;

    const failedRows: FailedRowDto[] = [];
    let successCount = 0;

    // Sequential processing — avoids deadlock on classId row-level lock
    for (const parsed of parsedRows) {
      if (parsed.dto === null) {
        // Validation error during parsing
        failedRows.push({
          row: parsed.rowIndex,
          reason: parsed.error ?? 'Lỗi không xác định',
        });
        continue;
      }

      try {
        if (importMode === 'UPDATE') {
          // UPDATE MODE Safeguards
          if (!parsed.studentCode) {
            throw new BadRequestException(
              'Mã học sinh không được để trống khi chọn chế độ cập nhật',
            );
          }

          const classStudent =
            await this.teacherBookRepository.findClassStudentByStudentCode(
              classId,
              parsed.studentCode,
            );

          if (!classStudent) {
            throw new NotFoundException(
              `Không tìm thấy học sinh có mã ${parsed.studentCode} trong lớp`,
            );
          }

          await this.updateStudentInfo(userId, classStudent.id, {
            full_name: parsed.dto.full_name,
            gender: parsed.dto.gender,
            date_of_birth: parsed.dto.date_of_birth,
            ethnicity: parsed.dto.ethnicity,
            phone: parsed.dto.phone,
            national_id: parsed.dto.national_id,
            parent_name: parsed.dto.parent_name,
            parent_phone: parsed.dto.parent_phone,
            province_code: parsed.dto.province_code,
            ward_code: parsed.dto.ward_code,
            street: parsed.dto.street,
          });
        } else {
          // CREATE MODE Safeguards: prevent duplicates
          const existingInClass =
            await this.teacherBookRepository.findClassStudentByName(
              classId,
              parsed.dto.full_name,
              parsed.dto.date_of_birth || null,
            );

          if (existingInClass) {
            throw new ConflictException(
              `Học sinh "${parsed.dto.full_name}" với ngày sinh này đã tồn tại trong lớp`,
            );
          }

          await this._runAddStudentTransaction(classId, codePrefix, parsed.dto);
        }
        successCount++;
      } catch (err) {
        let reason = 'Lỗi không xác định';
        if (err instanceof HttpException) {
          reason = err.message;
        } else {
          this.logger.error(
            `[AUDIT] Database/System error on import row=${parsed.rowIndex} student=${parsed.dto.full_name}:`,
            err instanceof Error ? err.stack : err,
          );
          reason = 'Lỗi cơ sở dữ liệu hoặc xung đột dữ liệu hệ thống';
        }
        failedRows.push({
          row: parsed.rowIndex,
          full_name: parsed.dto.full_name,
          reason,
        });
        this.logger.warn(
          `[AUDIT] importStudents | row=${parsed.rowIndex} failed | reason=${reason}`,
        );
      }
    }

    this.logger.log(
      `[AUDIT] importStudents complete | total=${parsedRows.length} | success=${successCount} | failed=${failedRows.length} | elapsed=${Date.now() - start}ms`,
    );

    return {
      message: `Import hoàn tất. Thành công: ${successCount}, Thất bại: ${failedRows.length}.`,
      total_rows: parsedRows.length,
      success_count: successCount,
      failed_rows: failedRows,
    };
  }

  /**
   * Lấy chi tiết thông tin của một học sinh trong lớp chủ nhiệm
   */
  async getStudentClassDetail(
    userId: number,
    classStudentId: number,
  ): Promise<StudentDetailResponseDto> {
    this.logger.log(
      `[AUDIT] Bắt đầu lấy chi tiết học sinh class_student_id=${classStudentId} cho user_id=${userId}`,
    );

    const { classId } = await this._resolveTeacherContext(userId);

    const classStudent = await this.teacherBookRepository.findClassStudentById(
      classStudentId,
      classId,
    );

    if (!classStudent) {
      this.logger.warn(
        `[AUDIT] Không tìm thấy học sinh class_student_id=${classStudentId} thuộc class_id=${classId}`,
      );
      throw new ForbiddenException(
        'Không có quyền truy cập thông tin học sinh này hoặc học sinh không tồn tại',
      );
    }

    const { student } = classStudent;
    const address = await this.addressRepository.getAddressByStudentId(
      student.id,
    );

    return {
      class_student_id: classStudent.id,
      student_id: student.id,
      student_code: student.student_code,
      full_name: student.full_name,
      gender: student.gender,
      date_of_birth: student.date_of_birth,
      ethnicity: student.ethnicity,
      national_id: student.national_id ? decrypt(student.national_id) : null,
      phone: student.phone ? decrypt(student.phone) : null,
      image_url: student.image_url,
      class_student_status: classStudent.status,
      enrolled_date: classStudent.enrolled_date,
      end_date: classStudent.end_date,
      parent_name: student.parent_name,
      parent_phone: student.parent_phone ? decrypt(student.parent_phone) : null,
      province_code: address?.province_code || null,
      ward_code: address?.ward_code || null,
      province: address?.province?.full_name || null,
      ward: address?.ward?.full_name || null,
      street: address?.street || null,
    };
  }

  /**
   * Cập nhật thông tin học sinh trong lớp chủ nhiệm (GVCN)
   */
  async updateStudentInfo(
    userId: number,
    classStudentId: number,
    dto: UpdateStudentDto,
  ): Promise<{ message: string; data: { class_student_id: number } }> {
    this.logger.log(
      `[AUDIT] Bắt đầu cập nhật học sinh class_student_id=${classStudentId} cho user_id=${userId}`,
    );

    const { classId } = await this._resolveTeacherContext(userId);

    const classStudent = await this.teacherBookRepository.findClassStudentById(
      classStudentId,
      classId,
    );

    if (!classStudent) {
      this.logger.warn(
        `[AUDIT] Không tìm thấy học sinh class_student_id=${classStudentId} thuộc class_id=${classId}`,
      );
      throw new ForbiddenException(
        'Không có quyền chỉnh sửa thông tin học sinh này hoặc học sinh không tồn tại',
      );
    }

    const { student } = classStudent;

    if (dto.national_id !== undefined) {
      dto.national_id = normalizeNationalId(dto.national_id) || null;
    }
    if (dto.phone !== undefined) {
      dto.phone = normalizePhone(dto.phone) || null;
    }
    if (dto.parent_phone !== undefined) {
      dto.parent_phone = normalizePhone(dto.parent_phone) || null;
    }

    return this.teacherBookRepository.transaction(async (tx) => {
      // 1. Kiểm tra trùng CCCD nếu có thay đổi
      if (dto.national_id) {
        const nationalIdHash = hashBlindIndex(dto.national_id);
        if (nationalIdHash) {
          const existingStudent =
            await this.teacherBookRepository.findStudentByNationalId(
              nationalIdHash,
              tx,
            );
          if (existingStudent && existingStudent.id !== student.id) {
            throw new ConflictException(
              'Học sinh có số CCCD này đã tồn tại trên hệ thống',
            );
          }
        }
      }

      // 2. Xử lý logic Địa chỉ (Address) theo DB mới (Address chứa student_id)
      // Lấy địa chỉ hiện tại từ mảng addresses (do quan hệ 1-nhiều hoặc 1-1 ở tầng Prisma)
      const currentAddress = student.addresses?.[0] || null;

      const hasAddressInput =
        dto.province_code !== undefined ||
        dto.ward_code !== undefined ||
        dto.street !== undefined;

      if (hasAddressInput) {
        const provinceCodeVal =
          dto.province_code !== undefined
            ? dto.province_code
            : (currentAddress?.province_code ?? null);
        const wardCodeVal =
          dto.ward_code !== undefined
            ? dto.ward_code
            : (currentAddress?.ward_code ?? null);
        const streetVal =
          dto.street !== undefined
            ? dto.street
            : (currentAddress?.street ?? null);

        const isAddressEmpty =
          !provinceCodeVal || provinceCodeVal.trim() === '';

        if (isAddressEmpty) {
          if (currentAddress) {
            await this.teacherBookRepository.deleteAddressByStudentId(
              student.id,
              tx,
            );
          }
        } else {
          if (!provinceCodeVal || provinceCodeVal.trim() === '') {
            throw new BadRequestException(
              'Địa chỉ phải có đầy đủ thông tin Tỉnh/Thành phố',
            );
          }

          const provinceExists =
            await this.addressRepository.findProvinceByCode(provinceCodeVal);
          if (!provinceExists) {
            throw new BadRequestException('Mã Tỉnh/Thành phố không tồn tại');
          }

          if (wardCodeVal && wardCodeVal.trim() !== '') {
            const wardExists =
              await this.addressRepository.findWardByCode(wardCodeVal);
            if (!wardExists) {
              throw new BadRequestException('Mã Phường/Xã không tồn tại');
            }
            if (wardExists.province_code !== provinceCodeVal) {
              throw new BadRequestException(
                'Phường/Xã không thuộc Tỉnh/Thành phố đã chọn',
              );
            }
          }

          await this.teacherBookRepository.upsertAddress({
            studentId: student.id,
            provinceCode: provinceCodeVal,
            wardCode: wardCodeVal || null,
            street: streetVal ? streetVal.trim() : null,
          });
        }
      }

      // 3. Chuẩn bị data cập nhật Student (Sử dụng StudentUpdateInput chuẩn của Prisma)
      const studentUpdateData: Prisma.StudentUpdateInput = {};

      if (dto.full_name !== undefined) {
        studentUpdateData.full_name = dto.full_name;
      }
      if (dto.gender !== undefined) {
        studentUpdateData.gender = dto.gender;
      }
      if (dto.date_of_birth !== undefined) {
        studentUpdateData.date_of_birth = dto.date_of_birth;
      }
      if (dto.ethnicity !== undefined) {
        studentUpdateData.ethnicity = dto.ethnicity;
      }
      if (dto.parent_name !== undefined) {
        studentUpdateData.parent_name = dto.parent_name;
      }

      // SĐT phụ huynh
      if (dto.parent_phone !== undefined) {
        if (dto.parent_phone === null || dto.parent_phone.trim() === '') {
          studentUpdateData.parent_phone = null;
          studentUpdateData.parent_phone_hash = null;
        } else {
          studentUpdateData.parent_phone = encrypt(dto.parent_phone);
          studentUpdateData.parent_phone_hash = hashBlindIndex(
            dto.parent_phone,
          );
        }
      }

      // Số điện thoại học sinh
      if (dto.phone !== undefined) {
        if (dto.phone === null || dto.phone.trim() === '') {
          studentUpdateData.phone = null;
          studentUpdateData.phone_hash = null;
        } else {
          studentUpdateData.phone = encrypt(dto.phone);
          studentUpdateData.phone_hash = hashBlindIndex(dto.phone);
        }
      }

      // CCCD học sinh
      if (dto.national_id !== undefined) {
        if (dto.national_id === null || dto.national_id.trim() === '') {
          studentUpdateData.national_id = null;
          studentUpdateData.national_id_hash = null;
        } else {
          studentUpdateData.national_id = encrypt(dto.national_id);
          studentUpdateData.national_id_hash = hashBlindIndex(dto.national_id);
        }
      }

      if (Object.keys(studentUpdateData).length > 0) {
        await tx.student.update({
          where: { id: student.id },
          data: studentUpdateData,
        });
      }

      return {
        message: 'Cập nhật thông tin học sinh thành công.',
        data: {
          class_student_id: classStudentId,
        },
      };
    });
  }
}
