import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AddressType } from '@prisma/client';

export class AddressResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: '01' })
  province_code!: string;

  @ApiPropertyOptional({ example: 'Thành phố Hà Nội', nullable: true })
  province_name?: string | null;

  @ApiPropertyOptional({ example: '00004', nullable: true })
  ward_code?: string | null;

  @ApiPropertyOptional({ example: 'Phường Ba Đình', nullable: true })
  ward_name?: string | null;

  @ApiPropertyOptional({ example: 'Số 1 Duy Tân', nullable: true })
  street?: string | null;

  @ApiProperty({ enum: AddressType, example: AddressType.PERMANENT })
  address_type!: AddressType;
}
