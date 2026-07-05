import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export type UserWithProfile = Prisma.UserGetPayload<{
  include: {
    student: {
      include: {
        addresses: {
          include: {
            province: true;
            ward: true;
          };
        };
      };
    };
    teacher: {
      include: {
        addresses: {
          include: {
            province: true;
            ward: true;
          };
        };
      };
    };
  };
}>;

@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Tìm kiếm thông tin người dùng đang hoạt động bằng ID, nạp kèm theo
   * thông tin Student/Teacher profile cùng Địa chỉ thường trú.
   * Dùng để phục vụ chức năng điền thông tin Sidebar và Profile sau khi đăng nhập.
   */
  async findByUserId(userId: number): Promise<UserWithProfile | null> {
    return this.prisma.user.findFirst({
      where: {
        id: userId,
        deleted_at: null,
      },
      include: {
        student: {
          where: { deleted_at: null },
          include: {
            addresses: {
              include: {
                province: true,
                ward: true,
              },
            },
          },
        },
        teacher: {
          where: { deleted_at: null },
          include: {
            addresses: {
              include: {
                province: true,
                ward: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Tìm kiếm User bằng username (hỗ trợ transaction)
   */
  async findUserByUsername(username: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.user.findUnique({
      where: { username },
    });
  }

  /**
   * Tìm kiếm User bằng id (hỗ trợ transaction)
   */
  async findUserById(id: number, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.user.findUnique({
      where: { id },
      select: { is_active: true },
    });
  }

  /**
   * Tạo tài khoản User mới
   */
  async createUser(data: Prisma.UserCreateInput, tx: Prisma.TransactionClient) {
    return tx.user.create({ data });
  }
}
