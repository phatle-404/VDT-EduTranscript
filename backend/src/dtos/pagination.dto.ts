import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty } from 'class-validator';

export class PaginationMetaDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  page_no!: number;

  @ApiProperty({ example: 20 })
  @IsInt()
  @IsNotEmpty()
  page_size!: number;

  @ApiProperty({ example: 5 })
  @IsInt()
  @IsNotEmpty()
  total_pages!: number;

  @ApiProperty({ example: 100 })
  @IsInt()
  @IsNotEmpty()
  total_items!: number;
}
