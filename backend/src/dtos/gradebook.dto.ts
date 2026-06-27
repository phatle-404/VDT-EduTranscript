import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  SemesterName,
  GradeLevel,
  EvaluationType,
  GradebookStatus,
} from '@prisma/client';
import {
  IsInt,
  IsString,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  AcademicYearSimpleResponseDto,
  SemesterResponseDto,
} from './curriculum.dto';

export class ClassResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id!: number;

  @ApiProperty({ example: '10A1' })
  @IsString()
  name!: string;

  @ApiProperty({ enum: GradeLevel, example: GradeLevel.GRADE_10 })
  @IsEnum(GradeLevel)
  grade_level!: GradeLevel;
}

export class MyClassesQueryDto {
  @ApiProperty({ example: '2025-2026' })
  @IsString()
  @IsNotEmpty()
  academic_year!: string;

  @ApiPropertyOptional({ enum: SemesterName })
  @IsOptional()
  @IsEnum(SemesterName)
  semester?: SemesterName;
}

export class MyClassesResponseDto {
  @ApiProperty({ type: [ClassResponseDto] })
  classes!: ClassResponseDto[];
}

export class SubjectInfoResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id!: number;

  @ApiProperty({ example: 'Toán học' })
  @IsString()
  name!: string;

  @ApiProperty({ enum: EvaluationType, example: EvaluationType.SCORE })
  @IsEnum(EvaluationType)
  evaluation_type!: EvaluationType;

  @ApiProperty({ example: 4 })
  @IsInt()
  frequent_score_count!: number;
}

export class SubjectAssignmentResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id!: number;

  @ApiProperty({ type: SubjectInfoResponseDto })
  subject!: SubjectInfoResponseDto;

  @ApiProperty({ type: ClassResponseDto })
  class!: ClassResponseDto;

  @ApiProperty({ type: SemesterResponseDto })
  semester!: SemesterResponseDto;

  @ApiProperty({ type: AcademicYearSimpleResponseDto })
  academic_year!: AcademicYearSimpleResponseDto;
}

export class GetSubjectAssignmentsQueryDto {
  @ApiProperty({ example: '2025-2026' })
  @IsString()
  @IsNotEmpty()
  academic_year!: string;

  @ApiPropertyOptional({ enum: SemesterName })
  @IsOptional()
  @IsEnum(SemesterName)
  semester?: SemesterName;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  class_id?: number;
}

export class SubjectAssignmentsResponseDto {
  @ApiProperty({ type: [SubjectAssignmentResponseDto] })
  assignments!: SubjectAssignmentResponseDto[];
}

export class GetGradebookQueryDto {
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
  @Max(50)
  page_size?: number = 20;
}

export class StudentGradeRowResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  student_id!: number;

  @ApiProperty({ example: '25100001' })
  @IsString()
  student_code!: string;

  @ApiProperty({ example: 'Nguyễn Văn An' })
  @IsString()
  full_name!: string;

  @ApiProperty({ example: [8.5, 7.0, 9.0, 8.0] })
  frequent_scores!: (number | null)[];

  @ApiProperty({ example: 8.0, nullable: true })
  score_midterm!: number | null;

  @ApiProperty({ example: 8.5, nullable: true })
  score_final!: number | null;

  @ApiProperty({ example: 8.2, nullable: true })
  average_score!: number | null;

  @ApiProperty({ example: 'Học sinh tích cực', nullable: true })
  remark!: string | null;
}

export class GradebookDataResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  assignment_id!: number;

  @ApiProperty({ type: SubjectInfoResponseDto })
  subject!: SubjectInfoResponseDto;

  @ApiProperty({ example: '10A1' })
  @IsString()
  class_name!: string;

  @ApiProperty({ enum: SemesterName, example: SemesterName.SEMESTER_1 })
  @IsEnum(SemesterName)
  semester_name!: SemesterName;

  @ApiProperty({ example: '2025-2026' })
  @IsString()
  academic_year_name!: string;

  @ApiProperty({ enum: GradebookStatus, example: GradebookStatus.DRAFT })
  @IsEnum(GradebookStatus)
  status!: GradebookStatus;

  @ApiProperty({ example: 1 })
  @IsInt()
  page_no!: number;

  @ApiProperty({ example: 20 })
  @IsInt()
  page_size!: number;

  @ApiProperty({ example: 45 })
  @IsInt()
  total!: number;

  @ApiProperty({ example: 3 })
  @IsInt()
  total_pages!: number;

  @ApiProperty({ type: [StudentGradeRowResponseDto] })
  students!: StudentGradeRowResponseDto[];
}
