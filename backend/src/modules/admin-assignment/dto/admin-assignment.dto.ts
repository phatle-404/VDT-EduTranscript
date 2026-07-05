import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsInt,
  IsEnum,
  IsArray,
  IsOptional,
  ArrayNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { GradeLevel } from '@prisma/client';

// ---------------------------------------------------------------------------
// Query DTOs
// ---------------------------------------------------------------------------

export class GetTeachersBySubjectQueryDto {
  @ApiProperty({ description: 'ID môn học' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  subject_id!: number;

  @ApiProperty({ enum: GradeLevel, description: 'Khối lớp' })
  @IsEnum(GradeLevel)
  @IsNotEmpty()
  grade_level!: GradeLevel;
}

// ---------------------------------------------------------------------------
// Request DTOs
// ---------------------------------------------------------------------------

export class CreateSubjectAssignmentDto {
  @ApiProperty({ description: 'ID lớp' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  class_id!: number;

  @ApiProperty({ description: 'ID môn học' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  subject_id!: number;

  @ApiProperty({ description: 'ID học kỳ' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  semester_id!: number;

  @ApiProperty({ description: 'ID giáo viên' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  teacher_id!: number;
}

export class UpdateSubjectAssignmentDto {
  @ApiProperty({ description: 'ID giáo viên mới' })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  teacher_id!: number;

  @ApiProperty({
    enum: GradeLevel,
    isArray: true,
    description: 'Danh sách khối lớp (không rỗng nếu truyền)',
    required: false,
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(GradeLevel, { each: true })
  @IsOptional()
  grade_levels?: GradeLevel[];
}

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

export class TeacherPickerDto {
  @ApiProperty()
  teacher_id!: number;

  @ApiProperty()
  teacher_code!: string;

  @ApiProperty()
  full_name!: string;
}

export class GetTeachersBySubjectResponseDto {
  @ApiProperty({ type: [TeacherPickerDto] })
  data!: TeacherPickerDto[];
}

export class SubjectAssignmentDetailDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  class_id!: number;

  @ApiProperty()
  subject_id!: number;

  @ApiProperty()
  semester_id!: number;

  @ApiProperty()
  teacher_id!: number;

  @ApiProperty()
  teacher_name!: string;

  @ApiProperty()
  created_at!: Date;
}
