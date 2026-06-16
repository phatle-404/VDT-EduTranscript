# Decorators Module

Thư mục `decorators` chứa các Custom Decorators tự định nghĩa trong NestJS để bổ sung siêu dữ liệu (metadata) hoặc xử lý tham số trực tiếp tại các Controller.

---

## 📂 Các Decorators Cốt lõi & Triển khai

Dưới đây là thiết kế và cách triển khai các custom decorators thường gặp trong ứng dụng quản lý học bạ:

### 1. `@CurrentUser()` (Param Decorator)
**Mục đích**: Trích xuất trực tiếp đối tượng thông tin người dùng hiện tại từ đối tượng `Request` (đã được JwtAuthGuard điền sau khi verify JWT token).

*Triển khai (`current-user.decorator.ts`):*
```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user; // Lấy thông tin user được gán bởi JwtStrategy

    return data ? user?.[data] : user;
  },
);
```

### 2. `@Public()` (Method Decorator)
**Mục đích**: Đánh dấu các endpoint không yêu cầu xác thực JWT (ví dụ: login, register, hoặc xem điểm công khai).

*Triển khai (`public.decorator.ts`):*
```typescript
import { SetMetadata } from '@nestjs/common';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const Public = () => SetMetadata(AUTH_CONSTANTS.IS_PUBLIC_KEY, true);
```

### 3. `@Roles(...roles: UserRole[])` (Method/Class Decorator)
**Mục đích**: Thiết lập phân quyền dựa trên vai trò (Role-Based Access Control - RBAC). Gắn các vai trò được phép truy cập vào metadata của endpoint.

*Triển khai (`roles.decorator.ts`):*
```typescript
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const Roles = (...roles: UserRole[]) => SetMetadata(AUTH_CONSTANTS.ROLES_KEY, roles);
```

---

## 💻 Hướng dẫn Sử dụng trong Controller

Khi viết các API Controller (ví dụ như chỉnh sửa điểm học tập, chỉ cho phép Giáo viên thực hiện), ta kết hợp sử dụng các decorators này:

```typescript
import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { UpdateScoreDto } from './dtos/update-score.dto';

@Controller('grades')
@UseGuards(RolesGuard) // RolesGuard sẽ đọc metadata được set từ @Roles()
export class GradeController {

  // Chỉ TEACHER mới có quyền cập nhật điểm số học bạ
  @Patch('update')
  @Roles(UserRole.TEACHER)
  async updateStudentScore(
    @CurrentUser('id') teacherId: number, // Trích xuất trực tiếp ID của Giáo viên
    @Body() dto: UpdateScoreDto,
  ) {
    return this.gradeService.updateScore(teacherId, dto);
  }

  // API lấy profile của chính học sinh/giáo viên đang đăng nhập
  @Get('me')
  async getMyProfile(@CurrentUser() user: any) {
    return user;
  }
}
```
