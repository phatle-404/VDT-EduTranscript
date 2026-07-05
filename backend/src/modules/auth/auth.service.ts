import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserRepository, BlacklistRepository } from '../../repositories';
import { JwtService } from '@nestjs/jwt';
import { getTokenExpiry, JwtPayload } from '../../common/utils/jwt.util';
import { LoginDto } from '../../dtos';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userRepository: UserRepository,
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
    this.logger.log(`[AUDIT] login | username=${dto.username}`);

    const user = await this.userRepository.findUserByUsername(dto.username);

    if (!user) {
      this.logger.warn(
        `[AUDIT] login failed | username=${dto.username} | reason=user not found`,
      );
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    if (!user.is_active) {
      this.logger.warn(
        `[AUDIT] login failed | username=${dto.username} | reason=account disabled`,
      );
      throw new ForbiddenException('Tài khoản đã bị vô hiệu hoá');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.password_hash,
    );

    if (!isPasswordValid) {
      this.logger.warn(
        `[AUDIT] login failed | username=${dto.username} | reason=invalid password`,
      );
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    const accessToken = this.jwtService.sign({ sub: user.id, role: user.role });

    this.logger.log(
      `[AUDIT] login success | user_id=${user.id} | role=${user.role}`,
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
    this.logger.log(`[AUDIT] logout | invalidating token`);
    await this.blacklistRepository.add(token, expiresAt);
    this.logger.log(`[AUDIT] logout success | token blacklisted`);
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
          `[AUDIT] validateToken failed | reason=token blacklisted`,
        );
        throw new UnauthorizedException('Token đã bị thu hồi');
      }

      const user = await this.userRepository.findUserById(payload.sub);

      if (!user?.is_active) {
        this.logger.warn(
          `[AUDIT] validateToken failed | user_id=${payload.sub} | reason=account inactive`,
        );
        throw new ForbiddenException('Tài khoản không hoạt động');
      }

      this.logger.debug(
        `[AUDIT] validateToken success | user_id=${payload.sub} | role=${payload.role}`,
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
        this.logger.warn(`[AUDIT] validateToken failed | reason=token expired`);
        throw new UnauthorizedException('Token đã hết hạn');
      }
      this.logger.warn(`[AUDIT] validateToken failed | reason=invalid token`);
      throw new UnauthorizedException('Token không hợp lệ');
    }
  }
}
