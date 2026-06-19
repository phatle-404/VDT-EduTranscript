import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
import { UserResponseDto } from '../dtos/user.dto';
import { decrypt } from '../common/utils/crypto.util';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private userRepository: UserRepository) {}

  /**
   * Lấy thông tin chi tiết của người dùng hiện tại (kèm theo profile học sinh/giáo viên và địa chỉ).
   * Trả về kết quả dưới dạng UserResponseDto chuẩn hóa theo vai trò.
   */
  async getCurrentUser(userId: number): Promise<UserResponseDto> {
    this.logger.log(
      `[AUDIT] getCurrentUser: Bắt đầu lấy thông tin người dùng ID: ${userId}`,
    );

    // Ủy quyền cho UserRepository tương tác với Database
    const user = await this.userRepository.findByUserId(userId);

    if (!user) {
      this.logger.warn(
        `[AUDIT] getCurrentUser thất bại: Không tìm thấy tài khoản người dùng ID: ${userId}`,
      );
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    if (!user.is_active) {
      this.logger.warn(
        `[AUDIT] getCurrentUser thất bại: Tài khoản đã bị khóa hoặc ngừng hoạt động cho ID: ${userId}`,
      );
      throw new ForbiddenException('Tài khoản đã bị khóa hoặc ngừng hoạt động');
    }

    // 3. Kiểm tra tính toàn vẹn dữ liệu của hồ sơ đi kèm (500 Internal Server Error)
    if (user.role === 'STUDENT' && !user.student) {
      this.logger.error(
        `[AUDIT] [LỖI HỆ THỐNG] Tài khoản ID ${userId} có vai trò STUDENT nhưng không có hồ sơ student đi kèm`,
      );
      throw new InternalServerErrorException(
        'Tài khoản có vai trò Học sinh nhưng hồ sơ học sinh chưa được khởi tạo',
      );
    }

    if (user.role === 'TEACHER' && !user.teacher) {
      this.logger.error(
        `[AUDIT] [LỖI HỆ THỐNG] Tài khoản ID ${userId} có vai trò TEACHER nhưng không có hồ sơ teacher đi kèm`,
      );
      throw new InternalServerErrorException(
        'Tài khoản có vai trò Giáo viên nhưng hồ sơ giáo viên chưa được khởi tạo',
      );
    }

    // Bảo mật: Loại bỏ password_hash trước khi trả về cho client hiển thị UI
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password_hash, ...rawUser } = user;

    this.logger.log(
      `[AUDIT] getCurrentUser thành công: Người dùng ID ${userId} (role: ${rawUser.role})`,
    );

    // Định hình cấu trúc dữ liệu trả về tùy theo vai trò (Role-based response shaping)
    if (rawUser.role === 'STUDENT' && rawUser.student) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id: _, user_id, full_name, ...studentInfo } = rawUser.student;
      return {
        id: rawUser.id,
        username: rawUser.username,
        role: rawUser.role,
        is_active: rawUser.is_active,
        ...studentInfo,
        full_name: rawUser.student.full_name,
        phone: decrypt(rawUser.student.phone) || '',
        national_id: decrypt(rawUser.student.national_id) || '',
        created_at: rawUser.student.created_at,
        updated_at: rawUser.student.updated_at,
      };
    }

    if (rawUser.role === 'TEACHER' && rawUser.teacher) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id: _, user_id, full_name, ...teacherInfo } = rawUser.teacher;
      return {
        id: rawUser.id,
        username: rawUser.username,
        role: rawUser.role,
        is_active: rawUser.is_active,
        ...teacherInfo,
        full_name: rawUser.teacher.full_name,
        phone: decrypt(rawUser.teacher.phone) || '',
        national_id: decrypt(rawUser.teacher.national_id) || '',
        created_at: rawUser.teacher.created_at,
        updated_at: rawUser.teacher.updated_at,
      };
    }

    return {
      id: rawUser.id,
      username: rawUser.username,
      full_name: rawUser.full_name,
      role: rawUser.role,
      is_active: rawUser.is_active,
      created_at: rawUser.created_at,
      updated_at: rawUser.updated_at,
    };
  }
}
