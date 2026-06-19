import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GradeLevel, SemesterName } from '@prisma/client';
import { IsInt, IsString, IsEnum, IsDate, IsOptional } from 'class-validator';

export class HomeroomClassDto {
  @ApiProperty({ example: 12 })
  @IsInt()
  homeroom_assignment_id: number;

  @ApiProperty({ example: 3 })
  @IsInt()
  teacher_id: number;

  @ApiProperty({ example: 5 })
  @IsInt()
  class_id: number;

  @ApiProperty({ example: '12A1-2526' })
  @IsString()
  class_code: string;

  @ApiProperty({ example: '12A1' })
  @IsString()
  class_name: string;

  @ApiProperty({ enum: GradeLevel, example: GradeLevel.GRADE_12 })
  @IsEnum(GradeLevel)
  grade_level: GradeLevel;

  @ApiProperty({ example: 3 })
  @IsInt()
  semester_id: number;

  @ApiProperty({ enum: SemesterName, example: SemesterName.SEMESTER_1 })
  @IsEnum(SemesterName)
  semester_name: SemesterName;

  @ApiProperty({ example: 2 })
  @IsInt()
  academic_year_id: number;

  @ApiProperty({ example: '2025-2026' })
  @IsString()
  academic_year_name: string;

  @ApiProperty({ example: '2025-09-01T00:00:00.000Z' })
  @IsDate()
  effective_date: Date;

  @ApiPropertyOptional({ example: null, nullable: true })
  @IsDate()
  @IsOptional()
  end_date: Date | null;
}
