import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BlacklistRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Thêm token vào danh sách đen khi user logout.
   */
  async add(token: string, expiresAt: Date): Promise<void> {
    await this.prisma.blacklistToken.upsert({
      where: { token },
      update: {},
      create: { token, expires_at: expiresAt },
    });
  }

  /**
   * Kiểm tra token có trong danh sách đen không.
   */
  async isBlacklisted(token: string): Promise<boolean> {
    const record = await this.prisma.blacklistToken.findUnique({
      where: { token },
    });
    return record !== null;
  }

  /**
   * Xóa các token đã hết hạn (gọi từ cron job để dọn DB).
   */
  async cleanup(): Promise<void> {
    await this.prisma.blacklistToken.deleteMany({
      where: { expires_at: { lt: new Date() } },
    });
  }
}
