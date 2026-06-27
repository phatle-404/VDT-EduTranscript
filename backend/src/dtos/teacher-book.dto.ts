import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  GradeLevel,
  SemesterName,
  ClassStudentStatus,
  Gender,
  Ethnicity,
} from '@prisma/client';
import {
  IsArray,
  IsInt,
  IsString,
  IsEnum,
  IsDate,
  IsOptional,
  IsIn,
  Max,
  MaxLength,
  Min,
  Matches,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class HomeroomClassResponseDto {
  @ApiProperty({ example: 12 })
  @IsInt()
  homeroom_assignment_id!: number;

  @ApiProperty({ example: 3 })
  @IsInt()
  teacher_id!: number;

  @ApiProperty({ example: 5 })
  @IsInt()
  class_id!: number;

  @ApiProperty({ example: '12A1-2526' })
  @IsString()
  class_code!: string;

  @ApiProperty({ example: '12A1' })
  @IsString()
  class_name!: string;

  @ApiProperty({ enum: GradeLevel, example: GradeLevel.GRADE_12 })
  @IsEnum(GradeLevel)
  grade_level!: GradeLevel;

  @ApiProperty({ example: 3 })
  @IsInt()
  semester_id!: number;

  @ApiProperty({ enum: SemesterName, example: SemesterName.SEMESTER_1 })
  @IsEnum(SemesterName)
  semester_name!: SemesterName;

  @ApiProperty({ example: 2 })
  @IsInt()
  academic_year_id!: number;

  @ApiProperty({ example: '2025-2026' })
  @IsString()
  academic_year_name!: string;

  @ApiProperty({ example: '2025-09-01T00:00:00.000Z' })
  @IsDate()
  effective_date!: Date;

  @ApiPropertyOptional({ example: null, nullable: true })
  @IsDate()
  @IsOptional()
  end_date?: Date | null;
}

export class GetStudentsQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page_no?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  page_size?: number = 10;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Transform(({ value }: { value: unknown }) => {
    return typeof value === 'string' ? value.trim() : value;
  })
  student_code?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) => {
    return typeof value === 'string' ? value.trim() : value;
  })
  full_name?: string;

  @ApiPropertyOptional({ enum: Ethnicity })
  @IsOptional()
  @IsEnum(Ethnicity)
  ethnicity?: Ethnicity;

  @ApiPropertyOptional({ enum: Gender })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @ApiPropertyOptional({
    enum: ClassStudentStatus,
    default: ClassStudentStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(ClassStudentStatus)
  class_student_status?: ClassStudentStatus;

  @ApiPropertyOptional({
    enum: ['student_code', 'full_name'],
    default: 'full_name',
  })
  @IsOptional()
  @IsIn(['student_code', 'full_name'])
  sort_by?: 'student_code' | 'full_name' = 'full_name';

  @ApiPropertyOptional({
    enum: ['asc', 'desc'],
    default: 'asc',
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sort_dir?: 'asc' | 'desc' = 'asc';
}

export class StudentInClassResponseDto {
  @ApiProperty()
  class_student_id!: number;

  @ApiProperty()
  student_id!: number;

  @ApiProperty()
  student_code!: string;

  @ApiProperty()
  full_name!: string;

  @ApiProperty({ enum: Gender })
  gender!: Gender;

  @ApiPropertyOptional()
  date_of_birth?: Date | null;

  @ApiPropertyOptional({ enum: Ethnicity })
  ethnicity?: Ethnicity | null;

  @ApiProperty({ enum: ClassStudentStatus })
  class_student_status!: ClassStudentStatus;

  @ApiPropertyOptional()
  parent_name?: string | null;

  @ApiPropertyOptional({ example: '090***5678' })
  parent_phone?: string | null;

  @ApiPropertyOptional()
  image_url?: string | null;

  @ApiProperty()
  enrolled_date!: Date;

  @ApiPropertyOptional()
  end_date?: Date | null;
}

export class GetStudentsResponseDto {
  @ApiProperty({ example: 5 })
  class_id!: number;

  @ApiProperty({ example: '12A1' })
  class_name!: string;

  @ApiProperty({ example: 1 })
  page_no!: number;

  @ApiProperty({ example: 10 })
  page_size!: number;

  @ApiProperty({ example: 15 })
  total!: number;

  @ApiProperty({ example: 2 })
  total_pages!: number;

  @ApiProperty({ example: 12 })
  count_active!: number;

  @ApiProperty({ example: 2 })
  count_transferred!: number;

  @ApiProperty({ example: 1 })
  count_withdrawn!: number;

  @ApiProperty({ type: [StudentInClassResponseDto] })
  students!: StudentInClassResponseDto[];
}

export class CreateStudentDto {
  @ApiProperty({ example: 'Nguyễn Văn A' })
  @IsString()
  @MaxLength(100)
  full_name!: string;

  @ApiProperty({ enum: Gender, example: Gender.MALE })
  @IsEnum(Gender)
  gender!: Gender;

  @ApiPropertyOptional({ example: '2008-01-01' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  date_of_birth?: Date;

  @ApiPropertyOptional({ enum: Ethnicity, example: Ethnicity.KINH })
  @IsOptional()
  @IsEnum(Ethnicity, {
    message: 'Dân tộc không hợp lệ',
  })
  ethnicity?: Ethnicity;

  @ApiPropertyOptional({ example: '0901234567' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{10}$/, { message: 'SĐT học sinh phải gồm đúng 10 chữ số' })
  phone?: string;

  @ApiPropertyOptional({ example: '079123456789' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{12}$/, { message: 'Số CCCD phải gồm đúng 12 chữ số' })
  national_id?: string;

  @ApiPropertyOptional({ example: 'Nguyễn Văn B' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  parent_name?: string;

  @ApiPropertyOptional({ example: '0909876543' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{10}$/, { message: 'SĐT phụ huynh phải gồm đúng 10 chữ số' })
  parent_phone?: string;

  @ApiPropertyOptional({ example: '01' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  province_code?: string;

  @ApiPropertyOptional({ example: '00004' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ward_code?: string;

  @ApiPropertyOptional({ example: 'Số 1, đường 2' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  street?: string;
}

export class CreateStudentResponseDto {
  @ApiProperty({
    example: 'Thêm học sinh mới và khởi tạo tài khoản thành công.',
  })
  message!: string;

  @ApiProperty()
  data!: {
    class_student_id: number;
    student_id: number;
    student_code: string;
    full_name: string;
    username: string;
    password_hint: string;
  };
}

// ---------------------------------------------------------------------------
// Excel Export Template
// ---------------------------------------------------------------------------

export class ExportTemplateQueryDto {
  @ApiPropertyOptional({
    description:
      'Danh sách cột tuỳ chọn cần loại bỏ khỏi template, cách nhau bằng dấu phẩy. ' +
      'Mặc định: tất cả cột tuỳ chọn đều được chọn (date_of_birth, ethnicity, phone, national_id, province_code, ward_code, street)',
    example: 'national_id,ward_code,street',
  })
  @IsOptional()
  @IsString()
  exclude?: string;
}

// ---------------------------------------------------------------------------
// Excel Import Students
// ---------------------------------------------------------------------------

export class FailedRowDto {
  @ApiProperty({ example: 3 })
  row!: number;

  @ApiPropertyOptional({ example: 'Nguyễn Văn A' })
  full_name?: string;

  @ApiProperty({ example: 'Giới tính phải là MALE hoặc FEMALE' })
  reason!: string;
}

export class ImportStudentsResponseDto {
  @ApiProperty({ example: 'Import hoàn tất.' })
  message!: string;

  @ApiProperty({ example: 10 })
  total_rows!: number;

  @ApiProperty({ example: 8 })
  success_count!: number;

  @ApiProperty({ type: [FailedRowDto] })
  @IsArray()
  failed_rows!: FailedRowDto[];
}

export class StudentDetailResponseDto {
  @ApiProperty()
  class_student_id!: number;

  @ApiProperty()
  student_id!: number;

  @ApiProperty()
  student_code!: string;

  @ApiProperty()
  full_name!: string;

  @ApiProperty({ enum: Gender })
  gender!: Gender;

  @ApiPropertyOptional()
  date_of_birth?: Date | null;

  @ApiPropertyOptional({ enum: Ethnicity })
  ethnicity?: Ethnicity | null;

  @ApiPropertyOptional()
  national_id?: string | null;

  @ApiPropertyOptional()
  phone?: string | null;

  @ApiPropertyOptional()
  image_url?: string | null;

  @ApiProperty({ enum: ClassStudentStatus })
  class_student_status!: ClassStudentStatus;

  @ApiProperty()
  enrolled_date!: Date;

  @ApiPropertyOptional()
  end_date?: Date | null;

  @ApiPropertyOptional()
  parent_name?: string | null;

  @ApiPropertyOptional({ example: '090***5678' })
  parent_phone?: string | null;

  @ApiPropertyOptional()
  province_code?: string | null;

  @ApiPropertyOptional()
  ward_code?: string | null;

  @ApiPropertyOptional()
  province?: string | null;

  @ApiPropertyOptional()
  ward?: string | null;

  @ApiPropertyOptional()
  street?: string | null;
}

export class UpdateStudentDto {
  @ApiPropertyOptional({ example: 'Nguyễn Văn A' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  full_name?: string;

  @ApiPropertyOptional({ enum: Gender, example: Gender.MALE })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @ApiPropertyOptional({ example: '2008-01-01', nullable: true })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  date_of_birth?: Date | null;

  @ApiPropertyOptional({
    enum: Ethnicity,
    example: Ethnicity.KINH,
    nullable: true,
  })
  @IsOptional()
  @IsEnum(Ethnicity, { message: 'Dân tộc không hợp lệ' })
  ethnicity?: Ethnicity | null;

  @ApiPropertyOptional({ example: '0901234567', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string | null;

  @ApiPropertyOptional({ example: '079123456789', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  national_id?: string | null;

  @ApiPropertyOptional({ example: 'Nguyễn Văn B', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  parent_name?: string | null;

  @ApiPropertyOptional({ example: '0909876543', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  parent_phone?: string | null;

  @ApiPropertyOptional({ example: '01', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  province_code?: string | null;

  @ApiPropertyOptional({ example: '00001', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ward_code?: string | null;

  @ApiPropertyOptional({ example: 'Số 1, đường 2', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  street?: string | null;
}
