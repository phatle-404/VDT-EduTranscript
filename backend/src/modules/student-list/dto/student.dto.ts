import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Gender, StudentStatus, Ethnicity } from '@prisma/client';
import { AddressResponseDto } from '../../address/dto/address.dto';
import { MediaResponseDto } from '../../media/dto/media.dto';

export class StudentResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'HS-2026-0001' })
  student_code!: string;

  @ApiProperty({ example: 'Nguyễn Văn A' })
  full_name!: string;

  @ApiPropertyOptional({ example: '0987654321', nullable: true })
  phone?: string | null;

  @ApiPropertyOptional({ example: '001206123456', nullable: true })
  national_id?: string | null;

  @ApiProperty({ enum: Gender, example: Gender.MALE })
  gender!: Gender;

  @ApiPropertyOptional({
    enum: Ethnicity,
    example: Ethnicity.KINH,
    nullable: true,
  })
  ethnicity?: Ethnicity | null;

  @ApiProperty({ enum: StudentStatus, example: StudentStatus.ACTIVE })
  status!: StudentStatus;

  @ApiPropertyOptional({ example: 'Nguyễn Văn B', nullable: true })
  parent_name?: string | null;

  @ApiPropertyOptional({ example: '0987654322', nullable: true })
  parent_phone?: string | null;

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  avatar?: MediaResponseDto | null;

  @ApiPropertyOptional({ type: () => AddressResponseDto, nullable: true })
  address?: AddressResponseDto | null;
}
