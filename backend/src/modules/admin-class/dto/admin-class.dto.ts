import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsArray,
  ValidateNested,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { GradeLevel, EvaluationType, SubjectType } from '@prisma/client';
import { PaginationMetaDto } from '../../../common/dtos/pagination.dto';

// ---------------------------------------------------------------------------
// Query DTOs
// ---------------------------------------------------------------------------

export class GetAdminClassesQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page_no?: number = 1;

  @ApiPropertyOptional({ default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  page_size?: number = 30;

  @ApiPropertyOptional({ description: 'Filter theo năm học' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  academic_year_id?: number;

  @ApiPropertyOptional({ enum: GradeLevel })
  @IsOptional()
  @IsEnum(GradeLevel)
  grade_level?: GradeLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ default: 'name', enum: ['name', 'class_code'] })
  @IsOptional()
  @IsString()
  sort_by?: string = 'name';

  @ApiPropertyOptional({ default: 'asc', enum: ['asc', 'desc'] })
  @IsOptional()
  @IsString()
  sort_order?: string = 'asc';
}

export class GetClassSubjectsQueryDto {
  @ApiProperty({ description: 'ID lớp học' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  class_id!: number;
}

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

export class AdminClassDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  class_code!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: GradeLevel })
  grade_level!: GradeLevel;

  @ApiProperty()
  academic_year_id!: number;

  @ApiProperty()
  academic_year_name!: string;

  @ApiProperty()
  student_count!: number;
}

export class AdminClassSummaryDto {
  @ApiProperty()
  total_all!: number;

  @ApiProperty()
  total_grade_10!: number;

  @ApiProperty()
  total_grade_11!: number;

  @ApiProperty()
  total_grade_12!: number;
}

export class GetAdminClassesResponseDto {
  @ApiProperty({ type: [AdminClassDto] })
  data!: AdminClassDto[];

  @ApiProperty({ type: PaginationMetaDto })
  pagination!: PaginationMetaDto;

  @ApiProperty({ type: AdminClassSummaryDto })
  summary!: AdminClassSummaryDto;
}

// --- Class Subjects ---

export class ClassSubjectSemesterSlotDto {
  @ApiProperty()
  semester_id!: number;

  @ApiPropertyOptional()
  assignment_id?: number;

  @ApiPropertyOptional()
  teacher_id?: number;

  @ApiPropertyOptional()
  teacher_name?: string;

  @ApiPropertyOptional()
  teacher_code?: string;

  @ApiProperty({ enum: ['ASSIGNED', 'UNASSIGNED'] })
  status!: 'ASSIGNED' | 'UNASSIGNED';
}

export class ClassSubjectRowDto {
  @ApiProperty()
  subject_id!: number;

  @ApiProperty()
  subject_code!: string;

  @ApiProperty()
  subject_name!: string;

  @ApiProperty({ enum: SubjectType })
  subject_type!: SubjectType;

  @ApiProperty({ enum: EvaluationType })
  evaluation_type!: EvaluationType;

  @ApiProperty({ enum: GradeLevel, isArray: true })
  grade_levels!: GradeLevel[];

  @ApiProperty()
  is_active!: boolean;

  @ApiPropertyOptional({ type: ClassSubjectSemesterSlotDto })
  semester1?: ClassSubjectSemesterSlotDto | null;

  @ApiPropertyOptional({ type: ClassSubjectSemesterSlotDto })
  semester2?: ClassSubjectSemesterSlotDto | null;
}

class ClassInfoDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: GradeLevel })
  grade_level!: GradeLevel;

  @ApiProperty()
  academic_year_id!: number;

  @ApiProperty()
  academic_year_name!: string;
}

export class GetClassSubjectsResponseDto {
  @ApiProperty({ type: ClassInfoDto })
  class!: ClassInfoDto;

  @ApiProperty({ type: [ClassSubjectRowDto] })
  subjects!: ClassSubjectRowDto[];
}

// --- Save Class Subjects ---

class SaveSubjectItemDto {
  @ApiProperty()
  @IsInt()
  subject_id!: number;

  @ApiProperty()
  @IsBoolean()
  is_active!: boolean;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  semester1_teacher_id?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  semester2_teacher_id?: number | null;
}

export class SaveClassSubjectsRequestDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  academic_year_id!: number;

  @ApiProperty({ type: [SaveSubjectItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveSubjectItemDto)
  subjects!: SaveSubjectItemDto[];
}

export class SaveClassSubjectsResponseDto {
  @ApiProperty()
  success!: boolean;

  @ApiProperty()
  saved!: number;
}

// --- Apply Grade ---

export class ApplyGradeRequestDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  academic_year_id!: number;
}

export class ApplyGradeResponseDto {
  @ApiProperty()
  applied!: number;

  @ApiProperty()
  skipped!: number;

  @ApiProperty({ type: [String] })
  errors!: string[];
}
