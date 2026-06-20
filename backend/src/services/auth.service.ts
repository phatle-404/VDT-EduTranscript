import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { getTokenExpiry, JwtPayload } from '../common/utils/jwt.util';
import { BlacklistRepository } from '../repositories/blacklist.repository';
import { LoginDto } from '../dtos/login.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly blacklistRepository: BlacklistRepository,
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
    this.logger.log(
      `[AUDIT] Đăng nhập: Bắt đầu xác thực cho tài khoản: ${dto.username}`,
    );

    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });

    if (!user) {
      this.logger.warn(
        `[AUDIT] Đăng nhập thất bại: Không tìm thấy tài khoản username: ${dto.username}`,
      );
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    if (!user.is_active) {
      this.logger.warn(
        `[AUDIT] Đăng nhập thất bại: Tài khoản đã bị khóa cho username: ${dto.username}`,
      );
      throw new ForbiddenException('Tài khoản đã bị vô hiệu hoá');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.password_hash,
    );

    if (!isPasswordValid) {
      this.logger.warn(
        `[AUDIT] Đăng nhập thất bại: Mật khẩu không chính xác cho username: ${dto.username}`,
      );
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    const accessToken = this.jwtService.sign({ sub: user.id, role: user.role });

    this.logger.log(
      `[AUDIT] Đăng nhập thành công: User ID ${user.id} (username: ${user.username}, role: ${user.role})`,
    );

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
    this.logger.log(`[AUDIT] Đăng xuất: Bắt đầu vô hiệu hóa token`);
    await this.blacklistRepository.add(token, expiresAt);
    this.logger.log(
      `[AUDIT] Đăng xuất thành công: Token đã được thêm vào danh sách đen`,
    );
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

      const isBlacklisted = await this.blacklistRepository.isBlacklisted(token);
      if (isBlacklisted) {
        this.logger.warn(
          `[AUDIT] Xác thực token thất bại: Token nằm trong danh sách đen`,
        );
        throw new UnauthorizedException('Token đã bị thu hồi');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { is_active: true },
      });

      if (!user?.is_active) {
        this.logger.warn(
          `[AUDIT] Xác thực token thất bại: Tài khoản người dùng ID ${payload.sub} không hoạt động`,
        );
        throw new ForbiddenException('Tài khoản không hoạt động');
      }

      this.logger.debug(
        `[AUDIT] Xác thực token thành công cho user ID ${payload.sub} (role: ${payload.role})`,
      );
      return payload;
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        this.logger.warn(`[AUDIT] Xác thực token thất bại: Token đã hết hạn`);
        throw new UnauthorizedException('Token đã hết hạn');
      }
      this.logger.warn(`[AUDIT] Xác thực token thất bại: Token không hợp lệ`);
      throw new UnauthorizedException('Token không hợp lệ');
    }
  }
}
