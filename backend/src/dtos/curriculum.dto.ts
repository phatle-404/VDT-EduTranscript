import { ApiProperty } from '@nestjs/swagger';
import { SemesterName } from '@prisma/client';
import { IsInt, IsString, IsEnum } from 'class-validator';

export class AcademicYearResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id!: number;

  @ApiProperty({ example: '2025-2026' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 2025 })
  @IsInt()
  start_year!: number;

  @ApiProperty({ example: 2026 })
  @IsInt()
  end_year!: number;
}

export class AcademicYearSimpleResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id!: number;

  @ApiProperty({ example: '2025-2026' })
  @IsString()
  name!: string;
}

export class SemesterResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id!: number;

  @ApiProperty({ enum: SemesterName, example: SemesterName.SEMESTER_1 })
  @IsEnum(SemesterName)
  name!: SemesterName;
}
