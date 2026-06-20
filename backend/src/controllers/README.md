# Controllers Module

Thư mục chứa các NestJS Controllers chịu trách nhiệm định tuyến và tiếp nhận yêu cầu HTTP đầu vào (tương đương với `api/api_v1/endpoints` trong dự án tham khảo).

---

## 📂 Cấu trúc thư mục Controllers

```plaintext
controllers/
├── README.md             # Tài liệu hướng dẫn này
└── user.controller.ts    # API liên quan đến quản lý tài khoản và thông tin cá nhân
```

---

## 💡 Triết lý Thiết kế & Trách nhiệm tầng Controller

Trong kiến trúc NestJS: **Controllers là Cổng vào (Entry Point)**.

1. **Tiếp nhận và Định tuyến**: Controller nghe các HTTP Request đến một endpoint cụ thể (ví dụ: `GET /users/me`).
2. **Ủy thác (Delegation)**: Controller không tự xử lý logic phức tạp hoặc truy vấn Database. Nó chỉ đơn giản là gọi đến phương thức tương ứng trong tầng **Service** và trả về kết quả nhận được.
3. **Validation và Serialization**: Thực hiện các validation đầu vào sơ bộ (sử dụng `ValidationPipe`) và xử lý format dữ liệu đầu ra (sử dụng `ClassSerializerInterceptor`) trước khi gửi về Client.

---

## 🛠️ Quy định & Best Practices cho Controller

1. **Không chứa Logic Nghiệp vụ (No Business Logic)**:
   - Không thực hiện tính toán, kiểm tra điều kiện, hoặc truy vấn database tại đây. Hãy để toàn bộ logic xử lý cho tầng Service.
2. **Sử dụng Decorators của NestJS**: 
   - Sử dụng các decorator như `@UseGuards()`, `@UseInterceptors()`, `@HttpCode()`, và `@ApiBearerAuth()` để cấu hình hành vi HTTP mà không cần can thiệp vào code controller.
3. **Sử dụng DTOs (Data Transfer Objects)**: 
   - Luôn khai báo và validate dữ liệu request thông qua các DTO (ví dụ: `CreateUserDto`, `UpdateUserDto`) để đảm bảo tính toàn vẹn dữ liệu.

---

## 💻 Ví dụ Triển khai & Sử dụng

*Controller `user.controller.ts` sử dụng `UserService`:*

```typescript
import { 
  Controller, 
  Get, 
  Patch, 
  Body, 
  UseGuards, 
  Req, 
  InternalServerErrorException 
} from '@nestjs/common';
import { UsersService } from '../services/user.service';
import { AuthGuard } from '../auth/auth.guard';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
export class UsersController {
  // Tiêm Service vào Controller
  constructor(private readonly usersService: UsersService) {}

  /**
   * Lấy thông tin người dùng hiện tại.
   * Endpoint: GET /users/me
   * Cần Token xác thực (sẽ được AuthGuard xử lý)
   */
  @UseGuards(AuthGuard)
  @Get('me')
  async getCurrentUser(@Req() req) {
    try {
      // req.user được gán bởi AuthGuard sau khi giải mã JWT thành công
      const userId = req.user.sub;
      return await this.usersService.getCurrentUser(userId);
    } catch (error) {
      // Ném lỗi để Global Exception Filter xử lý thành response HTTP
      throw new InternalServerErrorException('Có lỗi xảy ra khi tải thông tin');
    }
  }

  /**
   * Cập nhật thông tin người dùng.
   * Endpoint: PATCH /users/me
   */
  @UseGuards(AuthGuard)
  @Patch('me')
  async updateProfile(@Req() req, @Body() updateUserDto: UpdateUserDto) {
    const userId = req.user.sub;
    
    // Ủy thác công việc cho tầng Service
    return this.usersService.updateUserProfile(userId, updateUserDto);
  }
}
```
