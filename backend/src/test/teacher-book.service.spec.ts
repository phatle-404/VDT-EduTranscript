import { Test, TestingModule } from '@nestjs/testing';
import { TeacherBookService } from '../services';
import {
  TeacherBookRepository,
  UserRepository,
  AddressRepository,
} from '../repositories';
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
  Prisma,
  Ethnicity,
} from '@prisma/client';
import { encrypt, hashBlindIndex } from '../common/utils/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { TeacherHelper } from '../common/helpers/teacher.helper';

describe('TeacherBookService', () => {
  let service: TeacherBookService;
  let repository: typeof mockTeacherBookRepository;

  const mockTxProvinceFindUnique = jest.fn();
  const mockTxWardFindUnique = jest.fn();
  const mockTxAddressUpsert = jest.fn();
  const mockTxAddressDelete = jest.fn();
  const mockTxStudentUpdate = jest.fn();

  const mockTeacherBookRepository = {
    findActiveHomeroomAssignments: jest.fn(),
    findStudentsByClassId: jest.fn(),
    findStudentByNationalId: jest.fn(),
    lockClassById: jest.fn(),
    findLastStudentCodeByPrefix: jest.fn(),
    createAddress: jest.fn(),
    createStudent: jest.fn(),
    createClassStudent: jest.fn(),
    findClassStudentById: jest.fn(),
    updateStudent: jest.fn(),
    updateAddress: jest.fn(),
    deleteAddress: jest.fn(),
    transaction: jest.fn(
      (
        cb: (tx: Prisma.TransactionClient) => Promise<unknown>,
      ): Promise<unknown> =>
        cb({
          $executeRaw: jest.fn(),
          student: {
            findMany: jest.fn(),
            findFirst: jest.fn(),
            create: jest.fn(),
            update: mockTxStudentUpdate,
          },
          user: { findUnique: jest.fn(), create: jest.fn() },
          address: {
            create: jest.fn(),
            update: jest.fn(),
            delete: mockTxAddressDelete,
            upsert: mockTxAddressUpsert,
          },
          province: {
            findUnique: mockTxProvinceFindUnique,
          },
          ward: {
            findUnique: mockTxWardFindUnique,
          },
          classStudent: { create: jest.fn() },
        } as unknown as Prisma.TransactionClient),
    ),
    findProvinceByCode: jest.fn(),
    findWardByCode: jest.fn(),
    upsertAddress: jest.fn(),
    deleteAddressByStudentId: jest.fn(),
    updateStudentData: jest.fn(),
    findClassStudentByStudentCode: jest.fn(),
    findClassStudentByName: jest.fn(),
    findActiveClassStudentsForExport: jest.fn(),
    findAcademicYearByName: jest.fn(),
    createAcademicYear: jest.fn(),
    findClassByCode: jest.fn(),
    createClass: jest.fn(),
    findHomeroomAssignment: jest.fn(),
    createHomeroomAssignment: jest.fn(),
  };

  const mockAddressRepository = {
    getAddressByStudentId: jest.fn(),
    getAllProvinces: jest.fn(),
    getAllWards: jest.fn(),
    findProvinceByCode: jest.fn(),
    findWardByCode: jest.fn(),
  };

  const mockUserRepository = {
    findUserByUsername: jest.fn(),
    findUserById: jest.fn(),
    createUser: jest.fn(),
  };

  const mockTeacherHelper = {
    resolveActiveTeacher: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeacherBookService,
        {
          provide: TeacherBookRepository,
          useValue: mockTeacherBookRepository,
        },
        {
          provide: AddressRepository,
          useValue: mockAddressRepository,
        },
        {
          provide: UserRepository,
          useValue: mockUserRepository,
        },
        {
          provide: TeacherHelper,
          useValue: mockTeacherHelper,
        },
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn(
              (
                cb: (tx: Prisma.TransactionClient) => Promise<unknown>,
              ): Promise<unknown> =>
                cb({
                  $executeRaw: jest.fn(),
                  student: {
                    findMany: jest.fn(),
                    findFirst: jest.fn(),
                    create: jest.fn(),
                    update: mockTxStudentUpdate,
                  },
                  user: { findUnique: jest.fn(), create: jest.fn() },
                  address: {
                    create: jest.fn(),
                    update: jest.fn(),
                    delete: mockTxAddressDelete,
                    upsert: mockTxAddressUpsert,
                  },
                  province: {
                    findUnique: mockTxProvinceFindUnique,
                  },
                  ward: {
                    findUnique: mockTxWardFindUnique,
                  },
                  classStudent: { create: jest.fn() },
                } as unknown as Prisma.TransactionClient),
            ),
          },
        },
      ],
    }).compile();

    service = module.get<TeacherBookService>(TeacherBookService);
    repository = module.get(TeacherBookRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockTxProvinceFindUnique.mockReset();
    mockTxWardFindUnique.mockReset();
    mockTxAddressUpsert.mockReset();
    mockTxAddressDelete.mockReset();
    mockTxStudentUpdate.mockReset();
    mockAddressRepository.getAddressByStudentId.mockReset();
    mockAddressRepository.findProvinceByCode.mockReset();
    mockAddressRepository.findWardByCode.mockReset();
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
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({
        id: 2,
        full_name: 'Teacher Test',
      });
      repository.findActiveHomeroomAssignments.mockResolvedValue([]);

      await expect(service.getHomeroomClass(1)).rejects.toThrow(
        NotFoundException,
      );
      expect(
        mockTeacherBookRepository.findActiveHomeroomAssignments,
      ).toHaveBeenCalledWith(2);
    });

    it('should throw ConflictException if teacher has multiple active homeroom assignments', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({
        id: 2,
        full_name: 'Teacher Test',
      });
      repository.findActiveHomeroomAssignments.mockResolvedValue([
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

      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue({
        id: 2,
        full_name: 'Teacher Test',
      });
      repository.findActiveHomeroomAssignments.mockResolvedValue([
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
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([]);

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new NotFoundException('Bạn chưa được giao lớp chủ nhiệm'),
      );
    });

    it('should throw ConflictException if teacher has multiple active homeroom assignments', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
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
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findStudentsByClassId.mockRejectedValue(
        new Error('DB connection fail'),
      );

      await expect(service.getStudents(1, mockQuery)).rejects.toThrow(
        new InternalServerErrorException(
          'Lỗi hệ thống khi truy vấn danh sách học sinh',
        ),
      );
    });

    it('should throw BadRequestException if page_no is greater than total_pages', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findStudentsByClassId.mockResolvedValue({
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

      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findStudentsByClassId.mockResolvedValue({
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

    it('should throw ForbiddenException if class student does not exist or not in class', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(null);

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
              province: { full_name: 'Hanoi' },
              ward: { full_name: 'Dich Vong' },
            },
          ],
        },
      };

      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockAddressRepository.getAddressByStudentId.mockResolvedValue({
        province_code: '01',
        ward_code: '00001',
        street: '123 Street',
        province: { full_name: 'Hanoi' },
        ward: { full_name: 'Dich Vong' },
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
        province: 'Hanoi',
        ward: 'Dich Vong',
        street: '123 Street',
      });
    });
  });

  describe('updateStudentInfo', () => {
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

    it('should throw ForbiddenException if class student does not exist', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(null);

      await expect(
        service.updateStudentInfo(1, 999, { full_name: 'New Name' }),
      ).rejects.toThrow(
        new ForbiddenException(
          'Không có quyền chỉnh sửa thông tin học sinh này hoặc học sinh không tồn tại',
        ),
      );
    });

    it('should throw ConflictException if national_id already exists for another student', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      repository.findStudentByNationalId.mockResolvedValue({ id: 102 } as any);

      await expect(
        service.updateStudentInfo(1, 1, { national_id: '123456789012' }),
      ).rejects.toThrow(
        new ConflictException(
          'Học sinh có số CCCD này đã tồn tại trên hệ thống',
        ),
      );
    });

    it('should throw BadRequestException if province_code is invalid', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(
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
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(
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

    it('should create new address if not exists and valid province_code & ward_code are provided', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );
      mockAddressRepository.findProvinceByCode.mockResolvedValue({
        code: '01',
      });
      mockAddressRepository.findWardByCode.mockResolvedValue({
        code: '00001',
        province_code: '01',
      });
      repository.upsertAddress.mockResolvedValue({ id: 500 } as any);

      const result = await service.updateStudentInfo(1, 1, {
        province_code: '01',
        ward_code: '00001',
      });

      expect(repository.upsertAddress).toHaveBeenCalledWith({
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

      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(
        classStudentWithAddress as any,
      );
      mockAddressRepository.findProvinceByCode.mockResolvedValue({
        code: '02',
      });
      mockAddressRepository.findWardByCode.mockResolvedValue({
        code: '00002',
        province_code: '02',
      });
      repository.upsertAddress.mockResolvedValue({ id: 500 } as any);

      await service.updateStudentInfo(1, 1, {
        province_code: '02',
        ward_code: '00002',
      });

      expect(repository.upsertAddress).toHaveBeenCalledWith({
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
          addresses: [
            {
              id: 500,
              province_code: '01',
              ward_code: '00001',
            },
          ],
        },
      };

      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(
        classStudentWithAddress as any,
      );
      repository.deleteAddressByStudentId.mockResolvedValue(undefined);

      await service.updateStudentInfo(1, 1, {
        province_code: '',
        ward_code: null,
      });

      expect(repository.deleteAddressByStudentId).toHaveBeenCalledWith(
        101,
        expect.any(Object),
      );
    });

    it('should update parent phone number successfully', async () => {
      mockTeacherHelper.resolveActiveTeacher.mockResolvedValue(mockTeacher);
      repository.findActiveHomeroomAssignments.mockResolvedValue([
        mockAssignment,
      ]);
      repository.findClassStudentById.mockResolvedValue(
        mockClassStudent as any,
      );

      await service.updateStudentInfo(1, 1, {
        parent_phone: '0901234567',
      });

      expect(mockTxStudentUpdate).toHaveBeenCalledTimes(1);
      const calls = mockTxStudentUpdate.mock.calls as unknown as unknown[][];
      const callArgs = calls[0][0] as {
        where: { id: number };
        data: { parent_phone: string; parent_phone_hash: string };
      };
      expect(callArgs.where.id).toBe(101);
      expect(typeof callArgs.data.parent_phone).toBe('string');
      expect(callArgs.data.parent_phone_hash).toBe(
        hashBlindIndex('0901234567'),
      );
    });
  });
});
