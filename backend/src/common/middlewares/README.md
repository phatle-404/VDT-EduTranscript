# Middlewares Module

Thư mục `middlewares` chứa các Middleware (trung gian) xử lý các HTTP Request trước khi chúng đến được Guards, Interceptors hoặc Route Handlers của NestJS.

---

## 🔄 Luồng hoạt động của Middleware
Middleware chạy **đầu tiên** trong vòng đời request của NestJS (ngay sau khi request được server tiếp nhận). Nó có quyền truy cập đầy đủ vào các đối tượng `Request` và `Response` của Express/Fastify và hàm `next()` để chuyển tiếp quyền điều khiển sang middleware kế tiếp.

---

## 📂 Các Middlewares Cốt lõi & Triển khai

### 1. `LoggerMiddleware` (Ghi nhận thông tin Request HTTP)
**Mục đích**: Ghi nhận chi tiết tất cả các HTTP request gửi đến server bao gồm: Phương thức (Method), Đường dẫn (Path), Địa chỉ IP Client, Tên thiết bị (User-Agent), Mã phản hồi (Status Code), và thời gian xử lý tổng thể. Đây là thành phần thiết yếu để phục vụ phân tích hệ thống (System Auditing) và gỡ lỗi.

*Triển khai dạng Class (`logger.middleware.ts`):*
```typescript
import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP_REQUEST');

  use(req: Request, res: Response, next: NextFunction): void {
    const { ip, method, originalUrl } = req;
    const userAgent = req.get('user-agent') || '';
    const startTime = Date.now();

    // Lắng nghe sự kiện finish của response để tính toán kết quả
    res.on('finish', () => {
      const { statusCode } = res;
      const contentLength = res.get('content-length') || 0;
      const duration = Date.now() - startTime;

      this.logger.log(
        `[${method}] ${originalUrl} - ${statusCode} - ${contentLength}B - ${duration}ms - IP: ${ip} - UA: ${userAgent}`,
      );
    });

    next(); // Chuyển tiếp sang thành phần tiếp theo
  }
}
```

*Triển khai dạng Functional Middleware (Thay thế rút gọn nếu không cần Dependency Injection):*
```typescript
import { Request, Response, NextFunction } from 'express';

export function functionalLogger(req: Request, res: Response, next: NextFunction) {
  console.log(`📡 Request nhận: [${req.method}] ${req.originalUrl}`);
  next();
}
```

---

## ⚙️ Hướng dẫn cấu hình Đăng ký

Khác với Guards và Interceptors, Class-based middleware không thể đăng ký trực tiếp bằng decorator `@UseFilters()` hay thông qua các biến cấu hình thông thường. Chúng phải được đăng ký trong Module (thông qua phương thức `configure` triển khai interface `NestModule`):

*Đăng ký trong `app.module.ts`:*
```typescript
import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { LoggerMiddleware } from './common/middlewares/logger.middleware';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(LoggerMiddleware)
      // Áp dụng cho mọi route của hệ thống
      .forRoutes({ path: '*', method: RequestMethod.ALL });
      
      // Hoặc chỉ áp dụng cho một số route và loại trừ các route khác:
      // .exclude({ path: 'auth/login', method: RequestMethod.POST })
      // .forRoutes('students');
  }
}
```
