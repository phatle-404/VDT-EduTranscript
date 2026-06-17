import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
import { UserResponseDto } from '../dtos/user.dto';
import { decrypt } from '../common/utils/crypto.util';

@Injectable()
export class UserService {
  constructor(private userRepository: UserRepository) {}

  /**
   * Lấy thông tin chi tiết của người dùng hiện tại (kèm theo profile học sinh/giáo viên và địa chỉ).
   * Trả về kết quả dưới dạng UserResponseDto chuẩn hóa theo vai trò.
   */
  async getCurrentUser(userId: number): Promise<UserResponseDto> {
    // Ủy quyền cho UserRepository tương tác với Database
    const user = await this.userRepository.findByUserId(userId);

    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    if (!user.is_active) {
      throw new ForbiddenException('Tài khoản đã bị khóa hoặc ngừng hoạt động');
    }

    // 3. Kiểm tra tính toàn vẹn dữ liệu của hồ sơ đi kèm (500 Internal Server Error)
    if (user.role === 'STUDENT' && !user.student) {
      throw new InternalServerErrorException(
        'Tài khoản có vai trò Học sinh nhưng hồ sơ học sinh chưa được khởi tạo',
      );
    }

    if (user.role === 'TEACHER' && !user.teacher) {
      throw new InternalServerErrorException(
        'Tài khoản có vai trò Giáo viên nhưng hồ sơ giáo viên chưa được khởi tạo',
      );
    }

    // Bảo mật: Loại bỏ password_hash trước khi trả về cho client hiển thị UI
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password_hash, ...rawUser } = user;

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
