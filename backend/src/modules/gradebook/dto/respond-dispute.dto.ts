import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RespondDisputeDto {
  @ApiProperty({ example: 'Đã đối chiếu bài thi gốc, điểm nhập chính xác.' })
  @IsString()
  @IsNotEmpty()
  reply!: string;
}
