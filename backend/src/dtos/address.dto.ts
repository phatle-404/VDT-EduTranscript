import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AddressType } from '@prisma/client';

export class AddressResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Thành phố Hà Nội' })
  province: string;

  @ApiProperty({ example: 'Quận Cầu Giấy' })
  district: string;

  @ApiPropertyOptional({ example: 'Phường Dịch Vọng', nullable: true })
  ward?: string | null;

  @ApiPropertyOptional({ example: 'Số 1 Duy Tân', nullable: true })
  street?: string | null;

  @ApiProperty({ enum: AddressType, example: AddressType.PERMANENT })
  address_type: AddressType;
}
