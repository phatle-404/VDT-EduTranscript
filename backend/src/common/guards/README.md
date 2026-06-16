# Guards Module

Thư mục `guards` chứa các NestJS Guards có trách nhiệm xác thực (Authentication) và phân quyền (Authorization) truy cập vào các route của hệ thống.

---

## 🔄 Vòng đời và Vị trí của Guard
Trong NestJS, Guards chạy **sau** tất cả các Middleware và **trước** bất kỳ Interceptor hay Pipe nào. Guard trả về giá trị `boolean` (`true` để cho phép đi tiếp, `false` để từ chối và ném lỗi `403 Forbidden`).

---

## 📂 Các Guards Cốt lõi & Triển khai

### 1. `JwtAuthGuard` (Xác thực người dùng)
**Mục đích**: Kiểm tra sự hiện diện và tính hợp lệ của JWT token trong tiêu đề HTTP Request (`Authorization: Bearer <Token>`). Ngoài ra, guard này tự động kiểm tra xem endpoint có được đánh dấu là `@Public()` không để bỏ qua xác thực.

*Triển khai (`jwt-auth.guard.ts`):*
```typescript
import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    // Đọc metadata '@Public()' gắn trên method hoặc class
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      AUTH_CONSTANTS.IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic) {
      return true; // Cho phép truy cập không cần token
    }

    // Nếu không public, chạy phương thức xác thực mặc định của Passport Strategy
    return super.canActivate(context);
  }
}
```

### 2. `RolesGuard` (Phân quyền người dùng - RBAC)
**Mục đích**: Phân tách quyền truy cập dựa trên vai trò của người dùng (`UserRole`: `ADMIN`, `TEACHER`, `STUDENT`). Ví dụ: Chỉ giáo viên được sửa sổ điểm, chỉ admin được tạo tài khoản.

*Triển khai (`roles.guard.ts`):*
```typescript
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Đọc danh sách vai trò được phép cấu hình từ decorator @Roles()
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      AUTH_CONSTANTS.ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Nếu route không yêu cầu vai trò cụ thể nào, cho phép truy cập
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // 2. Lấy thông tin user trong Request (đã được nạp bởi JwtAuthGuard)
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Bạn phải đăng nhập để truy cập tài nguyên này');
    }

    // 3. Kiểm tra xem vai trò của user có thuộc danh sách được phép không
    const hasRole = requiredRoles.includes(user.role);
    if (!hasRole) {
      throw new ForbiddenException(`Tài khoản của bạn (${user.role}) không có quyền truy cập route này`);
    }

    return true;
  }
}
```

---

## ⚙️ Hướng dẫn cấu hình Đăng ký

### Đăng ký Toàn cục (Global Guards)
Để đăng ký bảo vệ toàn bộ ứng dụng (ngoại trừ các endpoint đánh dấu `@Public()`), cấu hình trong file `app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';

@Module({
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard, // JwtAuthGuard chạy trước để xác định user
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,   // RolesGuard chạy sau để check quyền của user đó
    },
  ],
})
export class AppModule {}
```
**Lưu ý**: Đăng ký guards toàn cục theo thứ tự như trên rất quan trọng vì `RolesGuard` cần thông tin `request.user` được thiết lập bởi `JwtAuthGuard`.
