import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MediaResponseDto } from './media.dto';
import {
  SemesterName,
  GradeLevel,
  EvaluationType,
  GradebookStatus,
  ProofType,
  DisputeStatus,
} from '@prisma/client';
import {
  IsInt,
  IsString,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  Min,
  Max,
  IsArray,
  IsNumber,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  AcademicYearSimpleResponseDto,
  SemesterResponseDto,
} from './curriculum.dto';

class ClassResponseDto {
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

class SubjectInfoResponseDto {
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

class SubjectAssignmentResponseDto {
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

class StudentGradeRowResponseDto {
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

  remark!: string | null;

  @ApiProperty({ type: [MediaResponseDto] })
  score_proofs!: MediaResponseDto[];

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  student_grade_id?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  is_disputed?: boolean;

  @ApiPropertyOptional({
    enum: DisputeStatus,
    example: DisputeStatus.PENDING,
    nullable: true,
  })
  @IsOptional()
  @IsEnum(DisputeStatus)
  dispute_status?: DisputeStatus | null;

  @ApiPropertyOptional({
    example: 'Sai điểm cuối kỳ',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  dispute_reason?: string | null;

  @ApiPropertyOptional({
    example: 'Đã nhận khiếu nại',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  dispute_reply?: string | null;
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

  @ApiPropertyOptional({ example: 'Sai điểm thi học kỳ' })
  @IsOptional()
  @IsString()
  rejection_note?: string | null;

  @ApiProperty({ example: true })
  can_submit!: boolean;

  @ApiPropertyOptional({ example: 5, nullable: true })
  @IsOptional()
  @IsInt()
  days_remaining?: number | null;

  @ApiPropertyOptional({ example: '2026-06-30T17:00:00Z', nullable: true })
  @IsOptional()
  @IsString()
  submission_deadline?: string | null;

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

export class ExportGradebookQueryDto {
  @ApiProperty({ example: '2025-2026' })
  @IsString()
  @IsNotEmpty()
  academic_year!: string;

  @ApiProperty({ enum: SemesterName, example: SemesterName.SEMESTER_1 })
  @IsEnum(SemesterName)
  @IsNotEmpty()
  semester!: SemesterName;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  subject_id!: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  class_id?: number;
}

export class ImportGradebookQueryDto {
  @ApiProperty({ example: '2025-2026' })
  @IsString()
  @IsNotEmpty()
  academic_year!: string;

  @ApiProperty({ enum: SemesterName, example: SemesterName.SEMESTER_1 })
  @IsEnum(SemesterName)
  @IsNotEmpty()
  semester!: SemesterName;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  subject_id!: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  class_id?: number;
}

export class ImportedSheetResultDto {
  @ApiProperty({ example: '10A1' })
  @IsString()
  class_name!: string;

  @ApiProperty({ example: 40 })
  @IsInt()
  imported_rows!: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  failed_rows!: number;

  @ApiProperty({ type: [String], example: [] })
  @IsString({ each: true })
  errors!: string[];
}

class ImportGradebookResponseDataDto {
  @ApiProperty({ type: [ImportedSheetResultDto] })
  processed_sheets!: ImportedSheetResultDto[];
}

export class ImportGradebookResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 'Nhập điểm thành công' })
  @IsString()
  message!: string;

  @ApiProperty({ type: ImportGradebookResponseDataDto })
  data!: ImportGradebookResponseDataDto;
}

class SaveGradeRowDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  student_id!: number;

  @ApiProperty({ type: [Number], example: [8.5, 7.0, null, null] })
  @IsArray()
  frequent_scores!: (number | null)[];

  @ApiProperty({ example: 8.0, nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  score_midterm!: number | null;

  @ApiProperty({ example: 8.5, nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  score_final!: number | null;

  @ApiProperty({ example: 'Học tập tốt', nullable: true })
  @IsOptional()
  @IsString()
  remark!: string | null;
}

export class SaveGradebookDto {
  @ApiProperty({ type: [SaveGradeRowDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveGradeRowDto)
  students!: SaveGradeRowDto[];
}

class PreviewSheetInfoDto {
  @ApiProperty({ example: '10A1' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 20 })
  @IsInt()
  rowCount!: number;
}

class PreviewImportResponseDataDto {
  @ApiProperty({ type: [PreviewSheetInfoDto] })
  sheets!: PreviewSheetInfoDto[];
}

export class PreviewImportResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: PreviewImportResponseDataDto })
  data!: PreviewImportResponseDataDto;
}

export class UploadScoreProofDto {
  @ApiProperty({ enum: ProofType, example: ProofType.MIDTERM })
  @IsEnum(ProofType)
  proof_type!: ProofType;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9)
  score_index?: number;
}
