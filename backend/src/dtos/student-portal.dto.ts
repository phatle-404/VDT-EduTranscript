import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsInt,
  Matches,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Gender, StudentStatus, Ethnicity, AcademicRank } from '@prisma/client';

// ─── Input DTOs ─────────────────────────────────────────────────────────────

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: '0987654321' })
  @IsOptional()
  @IsString()
  @Matches(/^0\d{9}$/, { message: 'Số điện thoại phải có 10 chữ số, bắt đầu bằng 0' })
  phone?: string;

  @ApiPropertyOptional({ example: 'Nguyễn Văn B' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  parentName?: string;

  @ApiPropertyOptional({ example: '123 Đường ABC', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  street?: string;

  @ApiPropertyOptional({ example: '79', description: 'Mã tỉnh/thành phố' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  provinceCode?: string;

  @ApiPropertyOptional({ example: '907', description: 'Mã phường/xã' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  wardCode?: string;

  @ApiPropertyOptional({ example: '0912345678' })
  @IsOptional()
  @IsString()
  @Matches(/^0\d{9}$/, { message: 'Số điện thoại phụ huynh phải có 10 chữ số, bắt đầu bằng 0' })
  parentContact?: string;

  @ApiPropertyOptional({ example: '123 Đường ABC', nullable: true, deprecated: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;
}

export class GetTranscriptsQueryDto {
  @ApiPropertyOptional({ example: 1, description: 'ID niên khóa' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  schoolYearId?: number;
}

// ─── Response DTOs ───────────────────────────────────────────────────────────

export class StudentProfileClassDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: '10A1-2526' })
  class_code!: string;

  @ApiProperty({ example: '10A1' })
  name!: string;

  @ApiProperty({ example: 'GRADE_10' })
  grade_level!: string;
}

export class StudentProfileAcademicYearDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: '2025-2026' })
  name!: string;
}

export class StudentProfileResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'HS-2026-0001' })
  student_code!: string;

  @ApiProperty({ example: 'Nguyễn Văn A' })
  full_name!: string;

  @ApiPropertyOptional({ example: '0987654321', nullable: true })
  phone?: string | null;

  @ApiPropertyOptional({ example: '001206123456', nullable: true })
  national_id?: string | null;

  @ApiProperty({ enum: Gender, example: Gender.MALE })
  gender!: Gender;

  @ApiPropertyOptional({ enum: Ethnicity, example: Ethnicity.KINH, nullable: true })
  ethnicity?: Ethnicity | null;

  @ApiProperty({ enum: StudentStatus, example: StudentStatus.ACTIVE })
  status!: StudentStatus;

  @ApiPropertyOptional({ example: '2006-06-12', nullable: true })
  date_of_birth?: Date | null;

  @ApiPropertyOptional({ example: 'Nguyễn Văn B', nullable: true })
  parent_name?: string | null;

  @ApiPropertyOptional({ example: '0987654322', nullable: true })
  parent_phone?: string | null;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg', nullable: true })
  avatar?: string | null;

  @ApiPropertyOptional({ example: '123 Đường ABC', nullable: true })
  address?: string | null;

  @ApiPropertyOptional({ example: '79', nullable: true })
  province_code?: string | null;

  @ApiPropertyOptional({ example: '907', nullable: true })
  ward_code?: string | null;

  @ApiPropertyOptional({ example: 'Hồ Chí Minh', nullable: true })
  province?: string | null;

  @ApiPropertyOptional({ example: 'Phường 14', nullable: true })
  ward?: string | null;

  @ApiPropertyOptional({ example: 'nguyenvana', nullable: true })
  username?: string | null;

  @ApiPropertyOptional({ type: () => StudentProfileClassDto, nullable: true })
  class?: StudentProfileClassDto | null;

  @ApiPropertyOptional({ type: () => StudentProfileAcademicYearDto, nullable: true })
  academic_year?: StudentProfileAcademicYearDto | null;
}

// ─── Transcript DTOs ─────────────────────────────────────────────────────────

export class TranscriptSubjectDto {
  @ApiProperty({ example: 'Toán' })
  subject_name!: string;

  @ApiProperty({ example: 'TOAN' })
  subject_code!: string;

  @ApiProperty({ example: 'SCORE' })
  evaluation_type!: string;

  @ApiPropertyOptional({ example: 8.5, nullable: true })
  midterm1?: number | null;

  @ApiPropertyOptional({ example: 9.0, nullable: true })
  final1?: number | null;

  @ApiPropertyOptional({ example: 8.0, nullable: true })
  midterm2?: number | null;

  @ApiPropertyOptional({ example: 9.5, nullable: true })
  final2?: number | null;

  @ApiPropertyOptional({ example: 8.8, nullable: true })
  overallGrade?: number | null;

  @ApiPropertyOptional({ example: 'Đạt', nullable: true })
  overallRemark?: string | null;
}

export class TranscriptYearSummaryDto {
  @ApiPropertyOptional({ example: 8.5, nullable: true })
  gpa?: number | null;

  @ApiPropertyOptional({ enum: AcademicRank, example: AcademicRank.GOOD, nullable: true })
  conduct?: AcademicRank | null;

  @ApiPropertyOptional({ example: 5, nullable: true, description: 'Xếp hạng trong lớp' })
  academicRanking?: number | null;
}

export class TranscriptResponseDto {
  @ApiProperty({ example: 1 })
  academicYearId!: number;

  @ApiProperty({ example: '2025-2026' })
  academicYearName!: string;

  @ApiProperty({ example: '10A1' })
  className!: string;

  @ApiProperty({ example: 'GRADE_10' })
  gradeLevel!: string;

  @ApiProperty({ type: () => TranscriptSubjectDto, isArray: true })
  subjects!: TranscriptSubjectDto[];

  @ApiProperty({ type: () => TranscriptYearSummaryDto })
  yearSummary!: TranscriptYearSummaryDto;
}
