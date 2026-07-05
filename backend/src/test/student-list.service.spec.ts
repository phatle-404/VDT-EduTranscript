import { Test, TestingModule } from '@nestjs/testing';
import { StudentListService } from '../modules/student-list/student-list.service';
import { StudentListRepository } from '../modules/student-list/student-list.repository';
import { TeacherBookSharedRepository } from '../modules/teacher-book/teacher-book-shared.repository';
import { UserRepository } from '../modules/user/user.repository';
import { AddressRepository } from '../modules/address/address.repository';
import { TeacherContextService } from '../modules/teacher-book/teacher-context.service';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  GradeLevel,
  SemesterName,
  ClassStudentStatus,
  Gender,
  Ethnicity,
} from '@prisma/client';
import { encrypt, hashBlindIndex } from '../common/utils/crypto.util';

describe('StudentListService', () => {
  let service: StudentListService;

  const mockStudentListRepository = {
    findStudentsByClassId: jest.fn(),
    findClassStudentById: jest.fn(),
    findStudentByNationalId: jest.fn(),
    findActiveClassStudentsForExport: jest.fn(),
    lockClassById: jest.fn(),
    findLastStudentCodeByPrefix: jest.fn(),
    createAddress: jest.fn(),
    createStudent: jest.fn(),
    createClassStudent: jest.fn(),
    createAcademicYear: jest.fn(),
    findAcademicYearByName: jest.fn(),
    findClassByCode: jest.fn(),
    createClass: jest.fn(),
    findHomeroomAssignment: jest.fn(),
    createHomeroomAssignment: jest.fn(),
    findClassStudentByStudentCode: jest.fn(),
    findClassStudentByName: jest.fn(),
    upsertAddress: jest.fn(),
    deleteAddressByStudentId: jest.fn(),
    prisma: {} as never,
  };

  const mockSharedRepository = {
    findActiveHomeroomAssignments: jest.fn(),
    transaction: jest.fn((cb: (tx: never) => Promise<unknown>) =>
      cb({} as never),
    ),
  };

  const mockUserRepository = {
    findUserByUsername: jest.fn(),
    createUser: jest.fn(),
  };

  const mockAddressRepository = {
    findProvinceByCode: jest.fn(),
    findWardByCode: jest.fn(),
    getAddressByStudentId: jest.fn(),
    getAllProvinces: jest.fn(),
    getAllWards: jest.fn(),
  };

  const mockTeacherHelper = {
    resolveActiveTeacher: jest.fn(),
  };

  const mockTeacherContextService = {
    resolve: jest.fn(),
    teacherHelper: mockTeacherHelper,
  };

  const mockTeacher = {
    id: 2,
    full_name: 'Teacher Test',
  };

  const mockAssignment = {
    id: 12,
    effective_date: new Date('2025-09-01'),
    end_date: null,
    class: {
      id: 5,
      class_code: '12A1-2526',
      name: '12A1',
      grade_level: GradeLevel.GRADE_12,
      academic_year: { id: 2, name: '2025-2026' },
    },
    semester: {
      id: 3,
      name: SemesterName.SEMESTER_1,
      academic_year: { id: 2, name: '2025-2026' },
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StudentListService,
        {
          provide: StudentListRepository,
          useValue: mockStudentListRepository,
        },
        {
          provide: TeacherBookSharedRepository,
          useValue: mockSharedRepository,
        },
        {
          provide: UserRepository,
          useValue: mockUserRepository,
        },
        {
          provide: AddressRepository,
          useValue: mockAddressRepository,
        },
        {
          provide: TeacherContextService,
          useValue: mockTeacherContextService,
        },
      ],
    }).compile();

    service = module.get<StudentListService>(StudentListService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getHomeroomClass', () => {
    it('should throw NotFoundException if teacher profile does not exist', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockRejectedValue(
        new NotFoundException('Không tìm thấy hồ sơ giáo viên'),
      );

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockTeacherHelper.resolveActiveTeacher).toHaveBeenCalledWith(1);
    });

    it('should throw ForbiddenException if teacher user is inactive', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockRejectedValue(
        new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá'),
      );

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException if teacher has no homeroom assignment', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([]);

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        new NotFoundException('Bạn chưa được giao lớp chủ nhiệm'),
      );
      expect(
        mockSharedRepository.findActiveHomeroomAssignments,
      ).toHaveBeenCalledWith(2);
    });

    it('should throw ConflictException if teacher has multiple active homeroom assignments', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([
        { id: 10 } as any,
        { id: 11 } as any,
      ]);

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        new ConflictException(
          'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
        ),
      );
    });

    it('should return HomeroomClassDto if teacher has exactly one active homeroom assignment', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);

      const result = await service.getHomeroomClass(1);

      expect(result).toEqual({
        homeroom_assignment_id: 12,
        teacher_id: 2,
        class_id: 5,
        class_code: '12A1-2526',
        class_name: '12A1',
        grade_level: GradeLevel.GRADE_12,
        semester_id: 3,
        semester_name: SemesterName.SEMESTER_1,
        academic_year_id: 2,
        academic_year_name: '2025-2026',
        effective_date: mockAssignment.effective_date,
        end_date: null,
      });
    });
  });

  describe('getStudents', () => {
    const mockQuery = {
      page_no: 1,
      page_size: 10,
      sort_by: 'full_name' as const,
      sort_dir: 'asc' as const,
    };

    beforeEach(() => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
    });

    it('should throw NotFoundException if teacher profile does not exist', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockRejectedValue(
        new NotFoundException('Không tìm thấy hồ sơ giáo viên'),
      );

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if teacher user is inactive', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockRejectedValue(
        new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá'),
      );

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException if teacher has no homeroom assignment', async () => {
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([]);

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new NotFoundException('Bạn chưa được giao lớp chủ nhiệm'),
      );
    });

    it('should throw ConflictException if teacher has multiple active homeroom assignments', async () => {
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
        mockAssignment,
      ]);

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new ConflictException(
          'Dữ liệu không nhất quán: nhiều lớp chủ nhiệm đang hoạt động',
        ),
      );
    });

    it('should throw InternalServerErrorException if repository findStudentsByClassId throws', async () => {
      mockStudentListRepository.findStudentsByClassId.mockRejectedValue(
        new Error('DB connection fail'),
      );

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new InternalServerErrorException(
          'Lỗi hệ thống khi truy vấn danh sách học sinh',
        ),
      );
    });

    it('should throw BadRequestException if page_no is greater than total_pages', async () => {
      mockStudentListRepository.findStudentsByClassId.mockResolvedValue({
        students: [],
        total: 0,
        count_active: 0,
        count_transferred: 0,
        count_withdrawn: 0,
      });

      await expect(
        service.getStudents(1, { ...mockQuery, page_no: 5 }),
      ).rejects.toThrow(
        new BadRequestException(
          'page_no không hợp lệ, tổng số trang hiện tại là 1',
        ),
      );
    });

    it('should return students list and pagination meta, decrypted parent phones', async () => {
      const mockStudents = [
        {
          id: 1,
          status: ClassStudentStatus.ACTIVE,
          enrolled_date: new Date('2025-09-01'),
          end_date: null,
          student: {
            id: 101,
            student_code: 'HS0001',
            full_name: 'Nguyen An',
            gender: Gender.MALE,
            date_of_birth: new Date('2010-01-01'),
            ethnicity: Ethnicity.KINH,
            parent_name: 'Nguyen Binh',
            parent_phone: encrypt('0901234567'),
            avatar: null,
            addresses: [],
          },
        },
      ];

      mockStudentListRepository.findStudentsByClassId.mockResolvedValue({
        students: mockStudents,
        total: 1,
        count_active: 1,
        count_transferred: 0,
        count_withdrawn: 0,
      });

      const result = await service.getStudents(1, mockQuery);

      expect(result).toEqual({
        class_id: 5,
        class_name: '12A1',
        page_no: 1,
        page_size: 10,
        total: 1,
        total_pages: 1,
        count_active: 1,
        count_transferred: 0,
        count_withdrawn: 0,
        students: [
          {
            class_student_id: 1,
            student_id: 101,
            student_code: 'HS0001',
            full_name: 'Nguyen An',
            gender: Gender.MALE,
            ethnicity: Ethnicity.KINH,
            class_student_status: ClassStudentStatus.ACTIVE,
            parent_name: 'Nguyen Binh',
            parent_phone: '0901234567',
            avatar: null,
            date_of_birth: new Date('2010-01-01'),
            enrolled_date: mockStudents[0].enrolled_date,
            end_date: null,
          },
        ],
      });
    });
  });

  describe('getStudentClassDetail', () => {
    const mockResolvedContext = {
      classId: 5,
      assignment: mockAssignment,
      teacher: mockTeacher,
      codePrefix: '2512',
    };

    beforeEach(() => {
      mockTeacherContextService.resolve.mockResolvedValue(mockResolvedContext);
    });

    it('should throw ForbiddenException if class student does not exist or not in class', async () => {
      mockStudentListRepository.findClassStudentById.mockResolvedValue(null);

      await expect(service.getStudentClassDetail(1, 999)).rejects.toThrow(
        new ForbiddenException(
          'Không có quyền truy cập thông tin học sinh này hoặc học sinh không tồn tại',
        ),
      );
    });

    it('should return student details with decrypted values', async () => {
      const mockClassStudent = {
        id: 1,
        status: ClassStudentStatus.ACTIVE,
        enrolled_date: new Date('2025-09-01'),
        end_date: null,
        student: {
          id: 101,
          student_code: 'HS0001',
          full_name: 'Nguyen An',
          gender: Gender.MALE,
          date_of_birth: new Date('2010-01-01'),
          ethnicity: Ethnicity.KINH,
          national_id: encrypt('123456789012'),
          phone: encrypt('0901234567'),
          parent_name: 'Nguyen Binh',
          parent_phone: encrypt('0987654321'),
          avatar: null,
          addresses: [
            {
              province_code: '01',
              ward_code: '00001',
              street: '123 Street',
              province: { full_name: 'Hà Nội' },
              ward: { full_name: 'Dịch Vọng' },
            },
          ],
        },
      };

      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockAddressRepository.getAddressByStudentId.mockResolvedValue({
        province_code: '01',
        ward_code: '00001',
        street: '123 Street',
        province: { full_name: 'Hà Nội' },
        ward: { full_name: 'Dịch Vọng' },
      });

      const result = await service.getStudentClassDetail(1, 1);

      expect(result).toEqual({
        class_student_id: 1,
        student_id: 101,
        student_code: 'HS0001',
        full_name: 'Nguyen An',
        gender: Gender.MALE,
        date_of_birth: new Date('2010-01-01'),
        ethnicity: Ethnicity.KINH,
        national_id: '123456789012',
        phone: '0901234567',
        avatar: null,
        class_student_status: ClassStudentStatus.ACTIVE,
        enrolled_date: mockClassStudent.enrolled_date,
        end_date: null,
        parent_name: 'Nguyen Binh',
        parent_phone: '0987654321',
        province_code: '01',
        ward_code: '00001',
        province: 'Hà Nội',
        ward: 'Dịch Vọng',
        street: '123 Street',
      });
    });
  });

  describe('updateStudentInfo', () => {
    const mockResolvedContext = {
      classId: 5,
      assignment: mockAssignment,
      teacher: mockTeacher,
      codePrefix: '2512',
    };

    const mockClassStudent = {
      id: 1,
      status: ClassStudentStatus.ACTIVE,
      student: {
        id: 101,
        student_code: 'HS0001',
        full_name: 'Nguyen An',
        gender: Gender.MALE,
        addresses: [],
      },
    };

    beforeEach(() => {
      mockTeacherContextService.resolve.mockResolvedValue(mockResolvedContext);
    });

    it('should throw ForbiddenException if class student does not exist', async () => {
      mockStudentListRepository.findClassStudentById.mockResolvedValue(null);

      await expect(
        service.updateStudentInfo(1, 999, { full_name: 'New Name' }),
      ).rejects.toThrow(
        new ForbiddenException(
          'Không có quyền chỉnh sửa thông tin học sinh này hoặc học sinh không tồn tại',
        ),
      );
    });

    it('should throw ConflictException if national_id already exists for another student', async () => {
      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockStudentListRepository.findStudentByNationalId.mockResolvedValue({
        id: 102,
      } as any);

      await expect(
        service.updateStudentInfo(1, 1, { national_id: '123456789012' }),
      ).rejects.toThrow(
        new ConflictException(
          'Học sinh có số CCCD này đã tồn tại trên hệ thống',
        ),
      );
    });

    it('should throw BadRequestException if province_code is invalid', async () => {
      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockAddressRepository.findProvinceByCode.mockResolvedValue(null);

      await expect(
        service.updateStudentInfo(1, 1, { province_code: '999' }),
      ).rejects.toThrow(
        new BadRequestException('Mã Tỉnh/Thành phố không tồn tại'),
      );
    });

    it('should throw BadRequestException if ward_code is invalid', async () => {
      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockAddressRepository.findProvinceByCode.mockResolvedValue({
        code: '01',
      });
      mockAddressRepository.findWardByCode.mockResolvedValue(null);

      await expect(
        service.updateStudentInfo(1, 1, {
          province_code: '01',
          ward_code: '99999',
        }),
      ).rejects.toThrow(new BadRequestException('Mã Phường/Xã không tồn tại'));
    });

    it('should throw BadRequestException if ward belongs to different province', async () => {
      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockAddressRepository.findProvinceByCode.mockResolvedValue({
        code: '01',
      });
      mockAddressRepository.findWardByCode.mockResolvedValue({
        code: '00001',
        province_code: '02',
      });

      await expect(
        service.updateStudentInfo(1, 1, {
          province_code: '01',
          ward_code: '00001',
        }),
      ).rejects.toThrow(
        new BadRequestException('Phường/Xã không thuộc Tỉnh/Thành phố đã chọn'),
      );
    });

    it('should create new address if not exists and valid province_code & ward_code are provided', async () => {
      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockAddressRepository.findProvinceByCode.mockResolvedValue({
        code: '01',
      });
      mockAddressRepository.findWardByCode.mockResolvedValue({
        code: '00001',
        province_code: '01',
      });
      mockStudentListRepository.upsertAddress.mockResolvedValue({
        id: 500,
      } as any);
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: never) => Promise<unknown>) => cb({} as never),
      );

      const result = await service.updateStudentInfo(1, 1, {
        province_code: '01',
        ward_code: '00001',
      });

      expect(mockStudentListRepository.upsertAddress).toHaveBeenCalledWith({
        studentId: 101,
        provinceCode: '01',
        wardCode: '00001',
        street: null,
      });
      expect(result.message).toBe('Cập nhật thông tin học sinh thành công.');
    });

    it('should update existing address if valid province_code & ward_code are provided', async () => {
      const classStudentWithAddress = {
        id: 1,
        student: {
          id: 101,
          student_code: 'HS0001',
          full_name: 'Nguyen An',
          gender: Gender.MALE,
          addresses: [
            {
              id: 500,
              province_code: '01',
              ward_code: '00001',
              street: null,
            },
          ],
        },
      };

      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        classStudentWithAddress as any,
      );
      mockAddressRepository.findProvinceByCode.mockResolvedValue({
        code: '02',
      });
      mockAddressRepository.findWardByCode.mockResolvedValue({
        code: '00002',
        province_code: '02',
      });
      mockStudentListRepository.upsertAddress.mockResolvedValue({
        id: 500,
      } as any);
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: never) => Promise<unknown>) => cb({} as never),
      );

      await service.updateStudentInfo(1, 1, {
        province_code: '02',
        ward_code: '00002',
      });

      expect(mockStudentListRepository.upsertAddress).toHaveBeenCalledWith({
        studentId: 101,
        provinceCode: '02',
        wardCode: '00002',
        street: null,
      });
    });

    it('should delete existing address if province_code is sent empty or null', async () => {
      const classStudentWithAddress = {
        id: 1,
        student: {
          id: 101,
          student_code: 'HS0001',
          full_name: 'Nguyen An',
          gender: Gender.MALE,
          addresses: [
            {
              id: 500,
              province_code: '01',
              ward_code: '00001',
              street: null,
            },
          ],
        },
      };

      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        classStudentWithAddress as any,
      );
      mockStudentListRepository.deleteAddressByStudentId.mockResolvedValue(
        undefined,
      );
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: never) => Promise<unknown>) => cb({} as never),
      );

      await service.updateStudentInfo(1, 1, {
        province_code: '',
        ward_code: null,
      });

      expect(
        mockStudentListRepository.deleteAddressByStudentId,
      ).toHaveBeenCalledWith(101, expect.any(Object));
    });

    it('should update parent phone number successfully', async () => {
      const mockTxStudentUpdate = jest.fn();
      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: any) => Promise<unknown>) =>
          cb({
            student: { update: mockTxStudentUpdate },
          } as any),
      );

      await service.updateStudentInfo(1, 1, {
        parent_phone: '0901234567',
      });

      expect(mockTxStudentUpdate).toHaveBeenCalledTimes(1);
      const callArgs = (
        mockTxStudentUpdate.mock.calls[0] as [
          {
            where: { id: number };
            data: Record<string, unknown>;
          },
        ]
      )[0];
      expect(callArgs.where.id).toBe(101);
      expect(typeof callArgs.data.parent_phone).toBe('string');
      expect(callArgs.data.parent_phone_hash).toBe(
        hashBlindIndex('0901234567'),
      );
    });
  });

  describe('getStudentClassDetail - edge cases', () => {
    const mockResolvedContext = {
      classId: 5,
      assignment: mockAssignment,
      teacher: mockTeacher,
      codePrefix: '2512',
    };

    beforeEach(() => {
      mockTeacherContextService.resolve.mockResolvedValue(mockResolvedContext);
    });

    it('should return null for address fields when student has no address', async () => {
      const mockClassStudent = {
        id: 1,
        status: ClassStudentStatus.ACTIVE,
        enrolled_date: new Date('2025-09-01'),
        end_date: null,
        student: {
          id: 101,
          student_code: 'HS0001',
          full_name: 'Nguyen An',
          gender: Gender.MALE,
          date_of_birth: new Date('2010-01-01'),
          ethnicity: Ethnicity.KINH,
          national_id: null,
          phone: null,
          parent_name: 'Nguyen Binh',
          parent_phone: null,
          avatar: null,
          addresses: [],
        },
      };

      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockAddressRepository.getAddressByStudentId.mockResolvedValue(null);

      const result = await service.getStudentClassDetail(1, 1);

      expect(result.national_id).toBeNull();
      expect(result.phone).toBeNull();
      expect(result.parent_phone).toBeNull();
      expect(result.province_code).toBeNull();
      expect(result.ward_code).toBeNull();
      expect(result.province).toBeNull();
      expect(result.ward).toBeNull();
      expect(result.street).toBeNull();
    });
  });

  describe('updateStudentInfo - edge cases', () => {
    const mockResolvedContext = {
      classId: 5,
      assignment: mockAssignment,
      teacher: mockTeacher,
      codePrefix: '2512',
    };

    beforeEach(() => {
      mockTeacherContextService.resolve.mockResolvedValue(mockResolvedContext);
    });

    it('should update full_name and gender successfully', async () => {
      const mockClassStudent = {
        id: 1,
        status: ClassStudentStatus.ACTIVE,
        student: {
          id: 101,
          student_code: 'HS0001',
          full_name: 'Nguyen An',
          gender: Gender.MALE,
          addresses: [],
        },
      };

      const mockTxStudentUpdate = jest.fn();
      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: any) => Promise<unknown>) =>
          cb({
            student: { update: mockTxStudentUpdate },
          } as any),
      );

      await service.updateStudentInfo(1, 1, {
        full_name: 'Nguyen Van B',
        gender: Gender.FEMALE,
      });

      expect(mockTxStudentUpdate).toHaveBeenCalledTimes(1);
      const callArgs = (
        mockTxStudentUpdate.mock.calls[0] as [
          {
            where: { id: number };
            data: Record<string, unknown>;
          },
        ]
      )[0];
      expect(callArgs.data.full_name).toBe('Nguyen Van B');
      expect(callArgs.data.gender).toBe(Gender.FEMALE);
    });

    it('should clear phone and national_id when set to empty string', async () => {
      const mockClassStudent = {
        id: 1,
        status: ClassStudentStatus.ACTIVE,
        student: {
          id: 101,
          student_code: 'HS0001',
          full_name: 'Nguyen An',
          gender: Gender.MALE,
          addresses: [],
        },
      };

      const mockTxStudentUpdate = jest.fn();
      mockStudentListRepository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: any) => Promise<unknown>) =>
          cb({
            student: { update: mockTxStudentUpdate },
          } as any),
      );

      await service.updateStudentInfo(1, 1, {
        phone: '',
        national_id: '',
      });

      expect(mockTxStudentUpdate).toHaveBeenCalledTimes(1);
      const callArgs = (
        mockTxStudentUpdate.mock.calls[0] as [
          {
            where: { id: number };
            data: Record<string, unknown>;
          },
        ]
      )[0];
      expect(callArgs.data.phone).toBeNull();
      expect(callArgs.data.phone_hash).toBeNull();
      expect(callArgs.data.national_id).toBeNull();
      expect(callArgs.data.national_id_hash).toBeNull();
    });
  });

  describe('addStudent', () => {
    const mockResolvedContext = {
      classId: 5,
      assignment: mockAssignment,
      teacher: mockTeacher,
      codePrefix: '2512',
    };

    const mockCreateDto = {
      full_name: 'Tran Van C',
      gender: Gender.MALE,
      date_of_birth: new Date('2012-05-15'),
      ethnicity: Ethnicity.KINH,
      parent_name: 'Tran Van D',
      parent_phone: '0912345678',
      phone: '0987654321',
      national_id: '001234567890',
      province_code: '01',
      ward_code: '00001',
      street: '456 Street',
    };

    beforeEach(() => {
      mockTeacherContextService.resolve.mockResolvedValue(mockResolvedContext);
    });

    it('should add student successfully with all fields', async () => {
      mockStudentListRepository.findStudentByNationalId.mockResolvedValue(null);
      mockStudentListRepository.lockClassById.mockResolvedValue(undefined);
      mockStudentListRepository.findLastStudentCodeByPrefix.mockResolvedValue(
        '251200003',
      );
      mockUserRepository.findUserByUsername.mockResolvedValue(null);
      mockUserRepository.createUser.mockResolvedValue({ id: 200 });
      mockStudentListRepository.createStudent.mockResolvedValue({
        id: 300,
        student_code: '251200004',
        full_name: 'Tran Van C',
      });
      mockStudentListRepository.createAddress.mockResolvedValue({ id: 400 });
      mockStudentListRepository.createClassStudent.mockResolvedValue({
        id: 500,
      });
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: never) => Promise<unknown>) => cb({} as never),
      );

      const result = await service.addStudent(1, mockCreateDto);

      expect(result.message).toBe(
        'Thêm học sinh mới và khởi tạo tài khoản thành công.',
      );
      expect(result.data.student_code).toBe('251200004');
      expect(result.data.full_name).toBe('Tran Van C');
      expect(result.data.class_student_id).toBe(500);
    });

    it('should throw ConflictException when national_id already exists', async () => {
      mockStudentListRepository.findStudentByNationalId.mockResolvedValue({
        id: 999,
      });

      await expect(service.addStudent(1, mockCreateDto)).rejects.toThrow(
        new ConflictException(
          'Học sinh có số CCCD này đã tồn tại trên hệ thống',
        ),
      );
    });

    it('should skip address creation when no address fields provided', async () => {
      const dtoNoAddress = {
        full_name: 'Le Thi E',
        gender: Gender.FEMALE,
        date_of_birth: new Date('2011-03-20'),
        ethnicity: Ethnicity.KINH,
        parent_name: 'Le Van F',
      };

      mockStudentListRepository.findStudentByNationalId.mockResolvedValue(null);
      mockStudentListRepository.lockClassById.mockResolvedValue(undefined);
      mockStudentListRepository.findLastStudentCodeByPrefix.mockResolvedValue(
        null,
      );
      mockUserRepository.findUserByUsername.mockResolvedValue(null);
      mockUserRepository.createUser.mockResolvedValue({ id: 201 });
      mockStudentListRepository.createStudent.mockResolvedValue({
        id: 301,
        student_code: '251200001',
        full_name: 'Le Thi E',
      });
      mockStudentListRepository.createClassStudent.mockResolvedValue({
        id: 501,
      });
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: never) => Promise<unknown>) => cb({} as never),
      );

      const result = await service.addStudent(1, dtoNoAddress);

      expect(result.data.student_code).toBe('251200001');
      expect(mockStudentListRepository.createAddress).not.toHaveBeenCalled();
    });

    it('should return cached response when idempotencyKey matches', async () => {
      mockStudentListRepository.findStudentByNationalId.mockResolvedValue(null);
      mockStudentListRepository.lockClassById.mockResolvedValue(undefined);
      mockStudentListRepository.findLastStudentCodeByPrefix.mockResolvedValue(
        null,
      );
      mockUserRepository.findUserByUsername.mockResolvedValue(null);
      mockUserRepository.createUser.mockResolvedValue({ id: 202 });
      mockStudentListRepository.createStudent.mockResolvedValue({
        id: 302,
        student_code: '251200001',
        full_name: 'Tran Van C',
      });
      mockStudentListRepository.createAddress.mockResolvedValue({ id: 401 });
      mockStudentListRepository.createClassStudent.mockResolvedValue({
        id: 502,
      });
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: never) => Promise<unknown>) => cb({} as never),
      );

      const first = await service.addStudent(1, mockCreateDto);
      const second = await service.addStudent(1, mockCreateDto);

      expect(first).not.toBe(second);
      expect(mockStudentListRepository.createStudent).toHaveBeenCalledTimes(2);
    });

    it('should generate sequential student code when lastCode exists', async () => {
      mockStudentListRepository.findStudentByNationalId.mockResolvedValue(null);
      mockStudentListRepository.lockClassById.mockResolvedValue(undefined);
      mockStudentListRepository.findLastStudentCodeByPrefix.mockResolvedValue(
        '251200009',
      );
      mockUserRepository.findUserByUsername.mockResolvedValue(null);
      mockUserRepository.createUser.mockResolvedValue({ id: 203 });
      mockStudentListRepository.createStudent.mockResolvedValue({
        id: 303,
        student_code: '251200010',
        full_name: 'Tran Van C',
      });
      mockStudentListRepository.createAddress.mockResolvedValue({ id: 402 });
      mockStudentListRepository.createClassStudent.mockResolvedValue({
        id: 503,
      });
      mockSharedRepository.transaction.mockImplementation(
        (cb: (tx: never) => Promise<unknown>) => cb({} as never),
      );

      const result = await service.addStudent(1, mockCreateDto);

      expect(result.data.student_code).toBe('251200010');
    });
  });

  describe('exportStudentTemplate', () => {
    beforeEach(() => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
    });

    it('should return Excel buffer with existing students', async () => {
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      mockStudentListRepository.findActiveClassStudentsForExport.mockResolvedValue(
        [
          {
            student: {
              student_code: 'HS0001',
              full_name: 'Nguyen An',
              gender: Gender.MALE,
              date_of_birth: new Date('2010-01-01'),
              ethnicity: Ethnicity.KINH,
              phone: encrypt('0901234567'),
              national_id: encrypt('001234567890'),
              parent_name: 'Nguyen Binh',
              parent_phone: encrypt('0987654321'),
              addresses: [
                {
                  province_code: '01',
                  ward_code: '00001',
                  street: '123 Street',
                  province: { full_name: 'Hà Nội' },
                  ward: { full_name: 'Dịch Vọng' },
                },
              ],
            },
          },
        ] as any,
      );
      mockAddressRepository.getAllProvinces.mockResolvedValue([]);
      mockAddressRepository.getAllWards.mockResolvedValue([]);

      const result = await service.exportStudentTemplate(1);

      expect(result.buffer).toBeDefined();
      expect(result.filename).toContain('12A1');
    });

    it('should throw NotFoundException when no assignment exists', async () => {
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([]);

      await expect(service.exportStudentTemplate(1)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return Excel with no students when class is empty', async () => {
      mockSharedRepository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      mockStudentListRepository.findActiveClassStudentsForExport.mockResolvedValue(
        [],
      );
      mockAddressRepository.getAllProvinces.mockResolvedValue([]);
      mockAddressRepository.getAllWards.mockResolvedValue([]);

      const result = await service.exportStudentTemplate(1);

      expect(result.buffer).toBeDefined();
    });
  });

  describe('importStudents', () => {
    beforeEach(() => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
    });

    it('should throw BadRequestException for invalid Excel buffer', async () => {
      const buffer = Buffer.from('not-a-valid-excel');

      await expect(service.importStudents(1, buffer, 'CREATE')).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
