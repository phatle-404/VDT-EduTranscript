import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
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
import { encrypt, decrypt, hashBlindIndex } from '../common/utils/crypto.util';
import {
  buildExcelTemplate,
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

  constructor(
    private readonly teacherBookRepository: TeacherBookRepository,
    private readonly userRepository: UserRepository,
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

    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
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

      let addressId = null;
      if (dto.province_code || dto.ward_code || dto.street) {
        const address = await this.teacherBookRepository.createAddress(
          {
            province_code: dto.province_code || '',
            ward_code: dto.ward_code || null,
            street: dto.street || null,
            address_type: 'PERMANENT',
          },
          tx,
        );
        addressId = address.id;
      }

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
          address_id: addressId,
          status: 'ACTIVE',
        },
        tx,
      );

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

    return buildExcelTemplate(excludedOptionals);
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
  ): Promise<ImportStudentsResponseDto> {
    const start = Date.now();
    this.logger.log(`[AUDIT] importStudents | user_id=${userId}`);

    // Resolve context once outside loop to avoid redundant queries (Fix H3)
    const { classId, codePrefix } = await this._resolveTeacherContext(userId);

    // Parse Excel file (Fix C1 / expectedHeaders removed)
    const parsedRows = await parseExcelBuffer(fileBuffer, this.prisma);

    if (parsedRows.length > MAX_IMPORT_ROWS) {
      throw new BadRequestException(
        `File vượt quá giới hạn ${MAX_IMPORT_ROWS} học sinh mỗi lần import`,
      );
    }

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
        await this._runAddStudentTransaction(classId, codePrefix, parsed.dto);
        successCount++;
      } catch (err) {
        const reason =
          err instanceof Error ? err.message : 'Lỗi không xác định';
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
      province_code: student.address?.province_code || null,
      ward_code: student.address?.ward_code || null,
      province: student.address?.province?.full_name || null,
      ward: student.address?.ward?.full_name || null,
      street: student.address?.street || null,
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

    return this.prisma.$transaction(async (tx) => {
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

      // 2. Xử lý logic Địa chỉ (Address)
      let newAddressId: number | null = null;
      const currentAddress = student.address;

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
          // Trường hợp xoá địa chỉ: set address_id = null trên student, rồi xoá address record cũ
          if (currentAddress) {
            await this.teacherBookRepository.updateStudent(
              student.id,
              { address_id: null },
              tx,
            );
            await this.teacherBookRepository.deleteAddress(
              currentAddress.id,
              tx,
            );
          }
        } else {
          // Nếu có thông tin địa chỉ, kiểm tra xem có thiếu province_code không
          if (!provinceCodeVal || provinceCodeVal.trim() === '') {
            throw new BadRequestException(
              'Địa chỉ phải có đầy đủ thông tin Tỉnh/Thành phố',
            );
          }

          // Kiểm tra xem tỉnh thành có tồn tại trong database không
          const provinceExists = await tx.province.findUnique({
            where: { code: provinceCodeVal },
          });
          if (!provinceExists) {
            throw new BadRequestException('Mã Tỉnh/Thành phố không tồn tại');
          }

          if (wardCodeVal && wardCodeVal.trim() !== '') {
            // Kiểm tra xem phường xã có tồn tại trong database không
            const wardExists = await tx.ward.findUnique({
              where: { code: wardCodeVal },
            });
            if (!wardExists) {
              throw new BadRequestException('Mã Phường/Xã không tồn tại');
            }
            if (wardExists.province_code !== provinceCodeVal) {
              throw new BadRequestException(
                'Phường/Xã không thuộc Tỉnh/Thành phố đã chọn',
              );
            }
          }

          if (currentAddress) {
            // Cập nhật địa chỉ hiện tại
            await this.teacherBookRepository.updateAddress(
              currentAddress.id,
              {
                province_code: provinceCodeVal,
                ward_code: wardCodeVal || null,
                street: streetVal ? streetVal.trim() : null,
              },
              tx,
            );
          } else {
            // Tạo địa chỉ mới
            const newAddress = await this.teacherBookRepository.createAddress(
              {
                province_code: provinceCodeVal,
                ward_code: wardCodeVal || null,
                street: streetVal ? streetVal.trim() : null,
                address_type: 'PERMANENT',
              },
              tx,
            );
            newAddressId = newAddress.id;
          }
        }
      }

      // 3. Chuẩn bị data cập nhật Student
      const studentUpdateData: Prisma.StudentUncheckedUpdateInput = {};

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

      if (newAddressId) {
        studentUpdateData.address_id = newAddressId;
      }

      if (Object.keys(studentUpdateData).length > 0) {
        await this.teacherBookRepository.updateStudent(
          student.id,
          studentUpdateData,
          tx,
        );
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
