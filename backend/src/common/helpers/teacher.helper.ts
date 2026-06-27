import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface ActiveTeacher {
  id: number;
  full_name: string;
}

@Injectable()
export class TeacherHelper {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Resolve teacher profile from userId and verify active status.
   * Throws NotFoundException if teacher not found.
   * Throws ForbiddenException if teacher account is inactive.
   */
  async resolveActiveTeacher(userId: number): Promise<ActiveTeacher> {
    const teacher = await this.prisma.teacher.findUnique({
      where: { user_id: userId },
      select: {
        id: true,
        full_name: true,
        user: { select: { is_active: true } },
      },
    });

    if (!teacher) {
      throw new NotFoundException('Không tìm thấy hồ sơ giáo viên');
    }
    if (!teacher.user?.is_active) {
      throw new ForbiddenException('Tài khoản giáo viên đã bị vô hiệu hoá');
    }

    return teacher;
  }
}
