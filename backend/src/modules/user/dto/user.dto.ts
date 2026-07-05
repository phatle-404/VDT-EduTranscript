import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { MediaResponseDto } from '../../media/dto/media.dto';

export class UserResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'username123' })
  username!: string;

  @ApiPropertyOptional({ example: 'Nguyễn Văn A', nullable: true })
  full_name?: string | null;

  @ApiProperty({ enum: UserRole, example: UserRole.STUDENT })
  role!: UserRole;

  @ApiProperty({ example: true })
  is_active!: boolean;

  @ApiProperty()
  created_at!: Date;

  @ApiProperty()
  updated_at!: Date;

  // Flattened Student Profile Fields
  @ApiPropertyOptional({ example: 'HS-2026-0001' })
  student_code?: string;

  @ApiPropertyOptional({ example: 'Kinh', nullable: true })
  ethnicity?: string | null;

  @ApiPropertyOptional({ example: 'ACTIVE' })
  status?: string;

  @ApiPropertyOptional({ example: 'Nguyễn Văn B', nullable: true })
  parent_name?: string | null;

  @ApiPropertyOptional({ example: '0987654321', nullable: true })
  parent_phone?: string | null;

  // Flattened Teacher Profile Fields
  @ApiPropertyOptional({ example: 'GV-2026-0002' })
  teacher_code?: string;

  // Common Flattened Profile Fields
  @ApiPropertyOptional({ example: '0987654321', nullable: true })
  phone?: string | null;

  @ApiPropertyOptional({ example: '123456789012', nullable: true })
  national_id?: string | null;

  @ApiPropertyOptional({ example: 'MALE' })
  gender?: string;

  @ApiPropertyOptional({ type: () => MediaResponseDto, nullable: true })
  avatar?: MediaResponseDto | null;

  @ApiPropertyOptional({ example: '2008-01-01', nullable: true })
  date_of_birth?: Date | null;

  @ApiPropertyOptional({ nullable: true })
  address_id?: number | null;

  @ApiPropertyOptional({ nullable: true })
  address?: any;
}
