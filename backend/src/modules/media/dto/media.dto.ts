import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProofType, MediaType } from '@prisma/client';
import { IsInt, IsString, IsEnum, IsOptional, IsDate } from 'class-validator';

export class MediaResponseDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id!: number;

  @ApiProperty({
    example: 'https://res.cloudinary.com/vdt/image/upload/v123/vdt/exam.jpg',
  })
  @IsString()
  image_url!: string;

  @ApiProperty({ enum: MediaType, example: MediaType.SCORE_PROOF })
  @IsEnum(MediaType)
  media_type!: MediaType;

  @ApiPropertyOptional({
    enum: ProofType,
    example: ProofType.MIDTERM,
    nullable: true,
  })
  @IsOptional()
  @IsEnum(ProofType)
  proof_type?: ProofType | null;

  @ApiPropertyOptional({ example: 0, nullable: true })
  @IsOptional()
  @IsInt()
  score_index?: number | null;

  @ApiProperty({ example: '2026-06-27T12:00:00.000Z' })
  @IsDate()
  uploaded_at!: Date;
}
