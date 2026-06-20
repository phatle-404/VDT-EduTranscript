import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Tìm kiếm thông tin người dùng đang hoạt động bằng ID, nạp kèm theo
   * thông tin Student/Teacher profile cùng Địa chỉ thường trú.
   * Dùng để phục vụ chức năng điền thông tin Sidebar và Profile sau khi đăng nhập.
   */
  async findByUserId(userId: number) {
    return this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        student: {
          include: {
            address: true,
          },
        },
        teacher: {
          include: {
            address: true,
          },
        },
      },
    });
  }
}
