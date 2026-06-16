import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { getTokenExpiry, JwtPayload } from '../common/utils/jwt.util';
import { BlacklistService } from './blacklist.service';
import { LoginDto } from '../dtos/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blacklistService: BlacklistService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Xác thực thông tin đăng nhập và tạo access token.
   * Trả về token và thông tin user cơ bản.
   */
  async login(dto: LoginDto): Promise<{
    accessToken: string;
    user: { id: number; username: string; role: string };
  }> {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });

    if (!user) {
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    if (!user.is_active) {
      throw new ForbiddenException('Tài khoản đã bị vô hiệu hoá');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.password_hash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    const accessToken = this.jwtService.sign({ sub: user.id, role: user.role });

    return {
      accessToken,
      user: { id: user.id, username: user.username, role: user.role },
    };
  }

  /**
   * Vô hiệu hoá token hiện tại bằng cách thêm vào blacklist.
   */
  async logout(token: string): Promise<void> {
    const expiresAt = getTokenExpiry(token);
    await this.blacklistService.add(token, expiresAt);
  }

  /**
   * Xác thực token đến từ cookie:
   * 1. Giải mã JWT
   * 2. Kiểm tra blacklist
   * 3. Kiểm tra is_active của user
   * Trả về JwtPayload để guard gán vào request.user.
   */
  async validateToken(token: string): Promise<JwtPayload> {
    try {
      const payload = this.jwtService.verify<JwtPayload>(token);

      const isBlacklisted = await this.blacklistService.isBlacklisted(token);
      if (isBlacklisted) {
        throw new UnauthorizedException('Token đã bị thu hồi');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { is_active: true },
      });

      if (!user?.is_active) {
        throw new ForbiddenException('Tài khoản không hoạt động');
      }

      return payload;
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Token đã hết hạn');
      }
      throw new UnauthorizedException('Token không hợp lệ');
    }
  }
}
