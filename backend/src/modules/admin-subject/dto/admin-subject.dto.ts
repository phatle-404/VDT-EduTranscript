import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsEnum,
  IsOptional,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EvaluationType, SubjectType, GradeLevel } from '@prisma/client';
import { PaginationMetaDto } from '../../../common/dtos/pagination.dto';

// ---------------------------------------------------------------------------
// Query DTOs
// ---------------------------------------------------------------------------

export class GetAdminSubjectsQueryDto {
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

  @ApiPropertyOptional({ enum: EvaluationType })
  @IsOptional()
  @IsEnum(EvaluationType)
  evaluation_type?: EvaluationType;

  @ApiPropertyOptional({ enum: SubjectType })
  @IsOptional()
  @IsEnum(SubjectType)
  subject_type?: SubjectType;

  @ApiPropertyOptional({ default: 'name', enum: ['name', 'subject_code'] })
  @IsOptional()
  @IsString()
  sort_by?: string = 'name';

  @ApiPropertyOptional({ default: 'asc', enum: ['asc', 'desc'] })
  @IsOptional()
  @IsString()
  sort_order?: string = 'asc';
}

// ---------------------------------------------------------------------------
// Request DTOs
// ---------------------------------------------------------------------------

export class CreateSubjectDto {
  @ApiProperty({ example: 'TOAN', description: 'Mã môn học (unique)' })
  @IsString()
  @IsNotEmpty()
  subject_code!: string;

  @ApiProperty({ example: 'Toán học' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ enum: EvaluationType, example: EvaluationType.SCORE })
  @IsEnum(EvaluationType)
  @IsNotEmpty()
  evaluation_type!: EvaluationType;

  @ApiProperty({ enum: SubjectType, example: SubjectType.CORE })
  @IsEnum(SubjectType)
  @IsNotEmpty()
  subject_type!: SubjectType;

  @ApiPropertyOptional({
    default: 0,
    description:
      'Số điểm thường xuyên (0-10, chỉ có ý nghĩa khi evaluation_type=SCORE)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  frequent_score_count?: number = 0;

  @ApiPropertyOptional({ enum: GradeLevel, isArray: true })
  @IsOptional()
  @IsEnum(GradeLevel, { each: true })
  grade_levels?: GradeLevel[];
}

export class UpdateSubjectDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ enum: SubjectType })
  @IsOptional()
  @IsEnum(SubjectType)
  subject_type?: SubjectType;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  frequent_score_count?: number;

  @ApiPropertyOptional({ enum: GradeLevel, isArray: true })
  @IsOptional()
  @IsEnum(GradeLevel, { each: true })
  grade_levels?: GradeLevel[];
}

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

export class AdminSubjectDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  subject_code!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: EvaluationType })
  evaluation_type!: EvaluationType;

  @ApiProperty({ enum: SubjectType })
  subject_type!: SubjectType;

  @ApiProperty()
  frequent_score_count!: number;

  @ApiProperty({ enum: GradeLevel, isArray: true })
  grade_levels!: GradeLevel[];
}

export class AdminSubjectSummaryDto {
  @ApiProperty()
  total_all!: number;

  @ApiProperty()
  total_score!: number;

  @ApiProperty()
  total_remark!: number;

  @ApiProperty()
  total_core!: number;

  @ApiProperty()
  total_secondary!: number;
}

export class GetAdminSubjectsResponseDto {
  @ApiProperty({ type: [AdminSubjectDto] })
  data!: AdminSubjectDto[];

  @ApiProperty({ type: PaginationMetaDto })
  pagination!: PaginationMetaDto;

  @ApiProperty({ type: AdminSubjectSummaryDto })
  summary!: AdminSubjectSummaryDto;
}
