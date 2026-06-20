# Services Module

Thư mục `services` chứa các lớp đại diện cho **Tầng Logic Nghiệp vụ (Business Logic Layer)** của hệ thống **VDT-EduTranscript**. 

Đây là nơi xử lý các quy tắc nghiệp vụ cốt lõi, điều phối luồng dữ liệu giữa các Repositories, kiểm tra tính hợp lệ sâu (deep validation), xử lý các giao dịch cơ sở dữ liệu (transactions) và kiểm soát lỗi nghiệp vụ trước khi phản hồi về cho Client.

---

## 📂 Cấu trúc thư mục Services

```plaintext
services/
├── README.md             # Tài liệu hướng dẫn này
└── user.service.ts       # Logic nghiệp vụ liên quan đến tài khoản, profile và phân quyền
```

---

## 💡 Triết lý Thiết kế & Trách nhiệm tầng Service

Trong cấu trúc ứng dụng NestJS sạch, tầng Service có các trách nhiệm chính sau:

1. **Thực thi Quy tắc Nghiệp vụ (Business Invariants)**:
   - Ví dụ: Xác thực xem Giáo viên có được phân công giảng dạy lớp học đó hay không trước khi cho phép nhập điểm; Kiểm tra trạng thái sổ điểm có đang ở chế độ `DRAFT` hoặc `REJECTED` mới được phép sửa đổi điểm số.
2. **Quản lý Giao dịch (Transaction Management)**:
   - Khi một hành động yêu cầu cập nhật nhiều bảng cùng một lúc (ví dụ: tạo Học sinh mới cần đồng thời tạo tài khoản trong bảng `User` và hồ sơ trong bảng `Student`), tầng Service chịu trách nhiệm chạy các câu lệnh này trong một transaction để đảm bảo tính toàn vẹn dữ liệu.
3. **Chuyển đổi dữ liệu & Bảo mật (Data Mapping & Security)**:
   - Lọc bỏ các thông tin nhạy cảm (như băm mật khẩu bằng `bcrypt` trước khi lưu, loại bỏ `password_hash` trước khi trả dữ liệu về).
4. **Kiểm soát Ngoại lệ HTTP (HTTP Exception Handling)**:
   - Dựa trên kết quả trả về từ Repository để ném ra các ngoại lệ NestJS phù hợp (ví dụ: `NotFoundException` (404), `ConflictException` (409)).

---

## 🛠️ Quy định & Best Practices cho Service

1. **Không viết trực tiếp câu lệnh truy vấn Database (Prisma/SQL)**:
   - Các dịch vụ không được tự động gọi `prisma.user.findMany` hay các lệnh tương tự. Tất cả tương tác với cơ sở dữ liệu phải được ủy thác qua các **Repositories** tương ứng được tiêm (inject) qua constructor.
2. **Giữ cho Controller mỏng (Skinny Controllers) và Service dày (Fat Services)**:
   - Controller chỉ làm nhiệm vụ tiếp nhận yêu cầu, gọi Service và trả về response. Toàn bộ logic kiểm tra và xử lý tính toán phải nằm ở Service.
3. **Thiết kế không trạng thái (Stateless Services)**:
   - Tránh lưu trữ trạng thái người dùng hoặc dữ liệu tạm thời trong các thuộc tính (properties) của lớp Service để đảm bảo tính an toàn khi chạy đa luồng hoặc mở rộng ứng dụng (horizontal scaling).

---

## 💻 Ví dụ Triển khai & Sử dụng

*Triển khai mẫu `user.service.ts` sử dụng `UserRepository`:*
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';

@Injectable()
export class UsersService {
  // Tiêm UserRepository vào Service
  constructor(private userRepository: UserRepository) {}

  /**
   * Nghiệp vụ lấy thông tin tài khoản hiện tại kèm profile để hiển thị Sidebar/Profile
   */
  async getCurrentUser(userId: number) {
    // 1. Tương tác DB qua Repository
    const user = await this.userRepository.findActiveUserWithProfiles(userId);

    // 2. Kiểm tra nghiệp vụ và ném lỗi HTTP phù hợp
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng hoạt động trong hệ thống');
    }

    // 3. Xử lý bảo mật thông tin trước khi trả dữ liệu về cho Controller
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password_hash, ...result } = user;
    return result;
  }
}
```
