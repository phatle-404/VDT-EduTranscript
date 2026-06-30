import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsIn, IsBoolean } from 'class-validator';
import {
  AcademicRank,
  Gender,
  EvaluationType,
  SemesterName,
  DisputeStatus,
  GradebookStatus,
  RemarkResult,
} from '@prisma/client';

type MonitoringTab = 'ALL' | 'INCOMPLETE' | AcademicRank;
export type TermFilter = 'SEMESTER_1' | 'SEMESTER_2' | 'YEARLY';
type SortBy = 'gpa' | 'student_code';
type SortDir = 'asc' | 'desc';

export class GetMonitoringQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page_no?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page_size?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description:
      'Filter tab: ALL, EXCELLENT, GOOD, FAIR, PASS, FAIL, INCOMPLETE',
    default: 'ALL',
  })
  @IsOptional()
  @IsString()
  @IsIn([
    'ALL',
    AcademicRank.EXCELLENT,
    AcademicRank.GOOD,
    AcademicRank.FAIR,
    AcademicRank.PASS,
    AcademicRank.FAIL,
    'INCOMPLETE',
  ])
  tab?: MonitoringTab;

  @ApiPropertyOptional({
    description: 'Filter by term: SEMESTER_1, SEMESTER_2, or YEARLY (default)',
    enum: ['SEMESTER_1', 'SEMESTER_2', 'YEARLY'],
    default: 'YEARLY',
  })
  @IsOptional()
  @IsString()
  @IsIn(['SEMESTER_1', 'SEMESTER_2', 'YEARLY'])
  term?: TermFilter;

  @ApiPropertyOptional({ enum: ['gpa', 'student_code'] })
  @IsOptional()
  @IsString()
  @IsIn(['gpa', 'student_code'])
  sort_by?: SortBy;

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sort_dir?: SortDir;
}

export class MonitoringTabCountsDto {
  @ApiProperty({ example: 45 })
  all!: number;

  @ApiProperty({ example: 12 })
  excellent!: number;

  @ApiProperty({ example: 20 })
  good!: number;

  @ApiProperty({ example: 10 })
  fair!: number;

  @ApiProperty({ example: 8 })
  pass!: number;

  @ApiProperty({ example: 3 })
  fail!: number;

  @ApiProperty({ example: 2 })
  incomplete!: number;
}

export class TermSubjectTbmDto {
  @ApiPropertyOptional({ example: 8.5, nullable: true })
  average_score!: number | RemarkResult | null;
}

export class MonitoringSubjectGradeDto {
  @ApiProperty({ example: 'TOAN' })
  subject_code!: string;

  @ApiProperty({ example: 'Toán học' })
  subject_name!: string;

  @ApiProperty({ enum: EvaluationType, example: EvaluationType.SCORE })
  evaluation_type!: EvaluationType;

  @ApiProperty({ type: () => TermSubjectTbmDto })
  semester_1!: TermSubjectTbmDto;

  @ApiProperty({ type: () => TermSubjectTbmDto })
  semester_2!: TermSubjectTbmDto;

  @ApiProperty({ type: () => TermSubjectTbmDto })
  yearly!: TermSubjectTbmDto;
}

export class StudentMonitoringRowDto {
  @ApiProperty({ example: 101 })
  student_id!: number;

  @ApiProperty({ example: 'HS-2026-001' })
  student_code!: string;

  @ApiProperty({ example: 'Lê Hoàng Nam' })
  full_name!: string;

  @ApiProperty({ enum: Gender, example: Gender.MALE })
  gender!: Gender;

  @ApiProperty({ example: true })
  is_verified_semester_1!: boolean;

  @ApiProperty({ example: false })
  is_verified_semester_2!: boolean;

  @ApiProperty({ type: [MonitoringSubjectGradeDto] })
  subjects!: MonitoringSubjectGradeDto[];

  @ApiPropertyOptional({ example: 8.2, nullable: true })
  semester_1_gpa?: number | null;

  @ApiPropertyOptional({ example: 'Khá', nullable: true })
  semester_1_rank?: string | null;

  @ApiPropertyOptional({ example: 8.5, nullable: true })
  semester_2_gpa?: number | null;

  @ApiPropertyOptional({ example: 'Tốt', nullable: true })
  semester_2_rank?: string | null;

  @ApiPropertyOptional({ example: 8.4, nullable: true })
  yearly_gpa?: number | null;

  @ApiPropertyOptional({ example: 'Tốt', nullable: true })
  yearly_rank?: string | null;
}

export class StudentMonitoringResponseDto {
  @ApiProperty({ example: 1 })
  class_id!: number;

  @ApiProperty({ example: '10A1' })
  class_name!: string;

  @ApiProperty({ example: 1 })
  page_no!: number;

  @ApiProperty({ example: 10 })
  page_size!: number;

  @ApiProperty({ example: 45 })
  total!: number;

  @ApiProperty({ example: 5 })
  total_pages!: number;

  @ApiProperty({ type: () => MonitoringTabCountsDto })
  tab_counts!: MonitoringTabCountsDto;

  @ApiProperty({ type: [StudentMonitoringRowDto] })
  students!: StudentMonitoringRowDto[];
}

export class ScoreDetailDto {
  @ApiProperty({ type: [Number], example: [9.0, 8.5, null], nullable: true })
  frequent!: (number | RemarkResult | null)[];

  @ApiProperty({ example: 9.0, nullable: true })
  midterm!: number | RemarkResult | null;

  @ApiProperty({ example: 8.5, nullable: true })
  final!: number | RemarkResult | null;

  @ApiProperty({ example: 8.9, nullable: true })
  average_score!: number | RemarkResult | null;

  @ApiProperty({ example: '2026-06-18T10:12:00.000Z' })
  updated_at!: string;

  @ApiProperty({ example: false })
  is_disputed!: boolean;

  @ApiPropertyOptional({
    enum: DisputeStatus,
    example: DisputeStatus.PENDING,
    nullable: true,
  })
  dispute_status?: DisputeStatus | null;

  @ApiPropertyOptional({
    example: 'Điểm giữa kỳ bị nhập nhầm',
    nullable: true,
  })
  dispute_reason?: string | null;

  @ApiPropertyOptional({
    example: 'Đã cập nhật lại điểm',
    nullable: true,
  })
  dispute_reply?: string | null;

  @ApiPropertyOptional({ example: 12 })
  student_grade_id?: number;

  @ApiPropertyOptional({
    enum: GradebookStatus,
    example: GradebookStatus.PENDING,
    nullable: true,
  })
  gradebook_status?: GradebookStatus | null;
}

export class DetailSubjectGradeDto {
  @ApiProperty({ example: 'TOAN' })
  subject_code!: string;

  @ApiProperty({ example: 'Toán học' })
  subject_name!: string;

  @ApiProperty({ enum: EvaluationType, example: EvaluationType.SCORE })
  evaluation_type!: EvaluationType;

  @ApiProperty({ type: () => ScoreDetailDto })
  semester_1!: ScoreDetailDto;

  @ApiProperty({ type: () => ScoreDetailDto })
  semester_2!: ScoreDetailDto;

  @ApiProperty({ type: () => TermSubjectTbmDto })
  yearly!: TermSubjectTbmDto;
}

export class StudentTermDetailResponseDto {
  @ApiProperty({ example: 101 })
  student_id!: number;

  @ApiProperty({ example: 'HS-2026-001' })
  student_code!: string;

  @ApiProperty({ example: 'Lê Hoàng Nam' })
  full_name!: string;

  @ApiProperty({ enum: SemesterName, example: SemesterName.SEMESTER_1 })
  term!: SemesterName;

  @ApiProperty({ example: true })
  is_verified!: boolean;

  @ApiProperty({ type: [DetailSubjectGradeDto] })
  subjects!: DetailSubjectGradeDto[];
}

export class CreateDisputeDto {
  @ApiProperty({ example: 12 })
  @IsInt()
  student_grade_id!: number;

  @ApiProperty({ example: 'Điểm thi giữa kỳ nhập nhầm 6.0 thay vì 8.5.' })
  @IsString()
  reason!: string;
}

export class VerifyTermDto {
  @ApiProperty({ example: 101 })
  @IsInt()
  student_id!: number;

  @ApiProperty({ enum: SemesterName, example: SemesterName.SEMESTER_1 })
  @IsString()
  @IsIn([SemesterName.SEMESTER_1, SemesterName.SEMESTER_2])
  term!: SemesterName;
}

export class ExportMonitoringQueryDto {
  @ApiPropertyOptional({ example: 'ALL' })
  @IsOptional()
  @IsString()
  @IsIn(['SEMESTER_1', 'SEMESTER_2', 'ALL'])
  term?: 'SEMESTER_1' | 'SEMESTER_2' | 'ALL' = 'ALL';

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  include_subjects?: boolean = false;
}
