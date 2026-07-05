import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';
import { EvaluationType, SubjectType, GradeLevel } from '@prisma/client';
import { AcademicYearSimpleResponseDto } from '../../curriculum/dto/curriculum.dto';

// ---------------------------------------------------------------------------
// Request DTOs
// ---------------------------------------------------------------------------

export class GetYearSubjectsQueryDto {
  @ApiProperty({ description: 'ID năm học' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  academic_year_id!: number;
}

export class ActivateYearSubjectDto {
  @ApiProperty({ description: 'ID năm học' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  academic_year_id!: number;

  @ApiProperty({ description: 'ID môn học' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  subject_id!: number;
}

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

export class YearSubjectStatusDto {
  @ApiProperty()
  subject_id!: number;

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

  @ApiProperty()
  is_active!: boolean;

  @ApiPropertyOptional()
  school_year_subject_id?: number;

  @ApiProperty()
  can_deactivate!: boolean;

  @ApiPropertyOptional()
  deactivate_block_reason?: string;
}

export class GetYearSubjectsResponseDto {
  @ApiProperty({ type: AcademicYearSimpleResponseDto })
  academic_year!: AcademicYearSimpleResponseDto;

  @ApiProperty({ type: [YearSubjectStatusDto] })
  subjects!: YearSubjectStatusDto[];
}

export class ActivateYearSubjectResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  academic_year_id!: number;

  @ApiProperty()
  subject_id!: number;
}
