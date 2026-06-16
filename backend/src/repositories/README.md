# Repositories Module
Thư mục `repositories` chứa các lớp đóng vai trò làm **Tầng Truy cập Dữ liệu (Data Access Layer - DAL)** trong kiến trúc backend của **VDT-EduTranscript**. 
Mục đích chính của tầng này là đóng gói (encapsulate) toàn bộ các câu lệnh truy vấn dữ liệu thông qua Prisma ORM, tách biệt hoàn toàn chi tiết lưu trữ cơ sở dữ liệu khỏi tầng logic nghiệp vụ (Services).
---
## 📂 Cấu trúc thư mục Repositories
```plaintext
repositories/
├── README.md             # Tài liệu hướng dẫn này
└── user.repository.ts    # Thực hiện truy xuất liên quan đến tài khoản, profile học sinh/giáo viên
```
---
## 💡 Triết lý Thiết kế & Mối quan hệ Kiến trúc
Trong thiết kế kiến trúc NestJS sạch (Clean Architecture / Layered Architecture):
```plaintext
Client ──► Controllers ──► Services (Nghiệp vụ) ──► Repositories (DAL) ──► Database (Prisma)
```
- **Controllers**: Nhận request HTTP, validate đầu vào sơ bộ và gọi đến Services.
- **Services**: Giải quyết bài toán nghiệp vụ, kiểm tra quyền hạn, thực hiện luồng tính toán, quản lý giao dịch (transactions), và gọi đến Repositories để lấy/ghi dữ liệu.
- **Repositories**: Chịu trách nhiệm duy nhất là tương tác với Database thông qua Prisma. Không chứa logic nghiệp vụ hay ném ra các HTTP Exception.
---
## 🛠️ Quy định & Best Practices cho Repository
1. **Đóng gói các quan hệ (Include & Select)**:
   - Các câu lệnh `include` hoặc `select` phức tạp của Prisma nên được viết gọn bên trong Repository. Services chỉ cần gọi hàm và nhận về dữ liệu đã được nạp đầy đủ.
2. **Không ném HTTP Exception**:
   - Repository không nên ném các lỗi HTTP như `NotFoundException` (404) hay `BadRequestException` (400). Hãy để Repository trả về `null` hoặc dữ liệu trống, và để tầng **Service** quyết định xem điều đó có cấu thành một lỗi HTTP hay không.
3. **Độc lập nghiệp vụ**:
   - Không xử lý phân quyền, xác thực hay lọc dữ liệu nhạy cảm (như băm/loại bỏ mật khẩu) ở tầng này. Hãy giữ cho Repository thuần túy là truy vấn dữ liệu.
---
## 💻 Ví dụ Triển khai & Sử dụng
### 1. Triển khai Repository (`user.repository.ts`)
```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}
  /**
   * Truy vấn thông tin tài khoản đang hoạt động kèm theo hồ sơ chi tiết và địa chỉ
   */
  async findActiveUserWithProfiles(userId: number) {
    return this.prisma.user.findUnique({
      where: {
        id: userId,
        is_active: true,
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
```
### 2. Tiêm (Inject) và sử dụng Repository trong Service (`user.service.ts`)
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
@Injectable()
export class UsersService {
  constructor(private userRepository: UserRepository) {}
  async getCurrentUser(userId: number) {
    // Gọi tầng repository truy xuất dữ liệu
    const user = await this.userRepository.findActiveUserWithProfiles(userId);
    // Xử lý lỗi nghiệp vụ tại tầng Service
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng hoạt động');
    }
    // Xử lý bảo mật thông tin tại tầng Service trước khi trả về Client
    const { password_hash, ...result } = user;
    return result;
  }
}
```