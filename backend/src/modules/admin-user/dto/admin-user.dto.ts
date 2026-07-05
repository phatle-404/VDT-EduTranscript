import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsDate,
  MinLength,
  Matches,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole, GradeLevel, Gender } from '@prisma/client';
import { PaginationMetaDto } from '../../../common/dtos/pagination.dto';

// ---------------------------------------------------------------------------
// Query DTOs
// ---------------------------------------------------------------------------

export class GetAdminUsersQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page_no?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  page_size?: number = 20;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_active?: boolean;

  @ApiPropertyOptional({ description: 'Lọc từ ngày (ISO string hoặc yyyy-MM-dd)' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  start_date?: Date;

  @ApiPropertyOptional({ description: 'Lọc đến ngày (ISO string hoặc yyyy-MM-dd)' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  end_date?: Date;

  @ApiPropertyOptional({
    default: 'created_at',
    enum: ['username', 'full_name', 'created_at'],
  })
  @IsOptional()
  @IsString()
  sort_by?: string = 'created_at';

  @ApiPropertyOptional({ default: 'desc', enum: ['asc', 'desc'] })
  @IsOptional()
  @IsString()
  sort_order?: string = 'desc';
}

// ---------------------------------------------------------------------------
// Request DTOs
// ---------------------------------------------------------------------------

export class CreateAdminUserDto {
  @ApiProperty({
    example: 'teacher01',
    description: 'Tên đăng nhập (>= 4 ký tự, chỉ chữ/số/_)',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Username chỉ được chứa chữ, số và dấu gạch dưới',
  })
  username!: string;

  @ApiProperty({ example: 'password123', description: 'Mật khẩu (>= 8 ký tự)' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'Nguyễn Văn A' })
  @IsString()
  @IsNotEmpty()
  full_name!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.TEACHER })
  @IsEnum(UserRole)
  @IsNotEmpty()
  role!: UserRole;

  // Chung
  @ApiPropertyOptional({ description: 'Số điện thoại' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ enum: Gender, description: 'Giới tính' })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  // STUDENT fields
  @ApiPropertyOptional({
    description: 'Mã học sinh (để trống để auto-gen)',
  })
  @IsOptional()
  @IsString()
  student_code?: string;

  @ApiPropertyOptional({ description: 'ID Class (required khi role=STUDENT)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  class_id?: number;

  // TEACHER fields
  @ApiPropertyOptional({
    description: 'Mã giáo viên (để trống để auto-gen)',
  })
  @IsOptional()
  @IsString()
  teacher_code?: string;

  @ApiPropertyOptional({
    description: 'ID Subject (required khi role=TEACHER)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  subject_id?: number;

  @ApiPropertyOptional({
    enum: GradeLevel,
    isArray: true,
    description: 'Khối dạy (required khi role=TEACHER)',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(GradeLevel, { each: true })
  grade_levels?: GradeLevel[];
}

export class UpdateAdminUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  full_name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_active?: boolean;

  @ApiPropertyOptional({ enum: Gender, description: 'Giới tính' })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  // TEACHER fields
  @ApiPropertyOptional({ description: 'Đổi môn dạy (cập nhật TeacherSubject)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  subject_id?: number;

  @ApiPropertyOptional({
    enum: GradeLevel,
    isArray: true,
    description: 'Đổi khối dạy',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(GradeLevel, { each: true })
  grade_levels?: GradeLevel[];

  // STUDENT fields
  @ApiPropertyOptional({ description: 'Chuyển lớp' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  class_id?: number;
}

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

class AdminUserDetailInfoStudentDto {
  @ApiProperty()
  student_code!: string;

  @ApiProperty()
  class_name!: string;

  @ApiProperty({ enum: GradeLevel })
  grade_level!: GradeLevel;
}

class AdminUserDetailInfoTeacherDto {
  @ApiProperty()
  teacher_code!: string;

  @ApiProperty()
  subject_name!: string;

  @ApiProperty({ enum: GradeLevel, isArray: true })
  grade_levels!: GradeLevel[];
}

export class AdminUserListItemDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  username!: string;

  @ApiProperty()
  full_name!: string;

  @ApiProperty({ enum: UserRole })
  role!: UserRole;

  @ApiProperty()
  is_active!: boolean;

  @ApiProperty()
  created_at!: Date;

  @ApiProperty()
  updated_at!: Date;

  @ApiPropertyOptional()
  gender?: string;

  @ApiPropertyOptional({ type: AdminUserDetailInfoStudentDto })
  detail_info?:
    | AdminUserDetailInfoStudentDto
    | AdminUserDetailInfoTeacherDto
    | null;
}

export class AdminUserSummaryDto {
  @ApiProperty()
  total_all!: number;

  @ApiProperty()
  total_admin!: number;

  @ApiProperty()
  total_teacher!: number;

  @ApiProperty()
  total_student!: number;
}

export class GetAdminUsersResponseDto {
  @ApiProperty({ type: [AdminUserListItemDto] })
  data!: AdminUserListItemDto[];

  @ApiProperty({ type: PaginationMetaDto })
  pagination!: PaginationMetaDto;

  @ApiProperty({ type: AdminUserSummaryDto })
  summary!: AdminUserSummaryDto;
}

export class AdminUserDetailDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  username!: string;

  @ApiProperty()
  full_name!: string;

  @ApiProperty({ enum: UserRole })
  role!: UserRole;

  @ApiProperty()
  is_active!: boolean;

  @ApiProperty()
  created_at!: Date;

  @ApiPropertyOptional()
  student_id?: number;

  @ApiPropertyOptional()
  teacher_id?: number;

  @ApiPropertyOptional()
  subject_id?: number;

  @ApiPropertyOptional({ enum: GradeLevel, isArray: true })
  grade_levels?: GradeLevel[];

  @ApiPropertyOptional()
  class_id?: number;
}
