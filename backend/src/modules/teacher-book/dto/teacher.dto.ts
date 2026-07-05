import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Gender } from '@prisma/client';
import { AddressResponseDto } from '../../address/dto/address.dto';
import { MediaResponseDto } from '../../media/dto/media.dto';

export class TeacherResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'GV-2026-0001' })
  teacher_code!: string;

  @ApiProperty({ example: 'Trần Thị C' })
  full_name!: string;

  @ApiPropertyOptional({ example: '0912345678', nullable: true })
  phone?: string | null;

  @ApiProperty({ example: '001206123457' })
  national_id!: string;

  @ApiProperty({ enum: Gender, example: Gender.FEMALE })
  gender!: Gender;

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  avatar?: MediaResponseDto | null;

  @ApiPropertyOptional({ type: () => AddressResponseDto, nullable: true })
  address?: AddressResponseDto | null;
}
