# Interceptors Module

Thư mục `interceptors` chứa các NestJS Interceptors có nhiệm vụ can thiệp vào vòng đời của HTTP Request/Response nhằm ghi log, chuyển đổi dữ liệu trả về hoặc xử lý ngoại lệ bổ sung.

---

## 🔄 Luồng hoạt động của Interceptor
Interceptor có khả năng can thiệp cả **trước** và **sau** khi Route Handler thực thi. Chúng hoạt động dựa trên thư viện **RxJS** mạnh mẽ để thao tác với các luồng dữ liệu bất đồng bộ.

---

## 📂 Các Interceptors Cốt lõi & Triển khai

### 1. `TransformInterceptor` (Chuẩn hóa phản hồi API)
**Mục đích**: Tự động chuyển đổi định dạng dữ liệu trả về từ bất kỳ Controller nào thành một cấu trúc JSON đồng nhất:
```json
{
  "success": true,
  "data": { ... },
  "message": "Thao tác thành công"
}
```

*Triển khai (`transform.interceptor.ts`):*
```typescript
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  success: boolean;
  data: T;
  message: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    return next.handle().pipe(
      map((responseBody) => {
        // Lấy HTTP response object để kiểm tra status code nếu cần
        const response = context.switchToHttp().getResponse();
        
        // Cấu trúc chuẩn hóa trả về cho Client
        return {
          success: response.statusCode >= 200 && response.statusCode < 300,
          data: responseBody?.data !== undefined ? responseBody.data : responseBody,
          message: responseBody?.message || 'Thao tác thành công',
        };
      }),
    );
  }
}
```

### 2. `LoggingInterceptor` (Ghi nhận thời gian xử lý API)
**Mục đích**: Đo lường và ghi log thời gian phản hồi của mỗi endpoint nhằm phát hiện các API bị nghẽn (bottleneck).

*Triển khai (`logging.interceptor.ts`):*
```typescript
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP_PERF');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const method = request.method;
    const url = request.url;
    const now = Date.now();

    return next.handle().pipe(
      tap(() => {
        const responseTime = Date.now() - now;
        this.logger.log(`[${method}] ${url} - Phản hồi sau: ${responseTime}ms`);
      }),
    );
  }
}
```

---

## ⚙️ Hướng dẫn cấu hình Đăng ký

### 1. Đăng ký Toàn cục (Global Interceptor)
Thông thường, ta muốn chuẩn hóa định dạng trả về cho mọi API trong hệ thống. Cấu hình đăng ký toàn cục trong file `main.ts`:

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Đăng ký các interceptor toàn cục
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalInterceptors(new LoggingInterceptor());

  await app.listen(3000);
}
bootstrap();
```

### 2. Đăng ký Cục bộ trên từng Controller (Local Interceptor)
Nếu chỉ muốn áp dụng cho một Controller hoặc Route nhất định (ví dụ: tắt transform response khi trả về file tải xuống):

```typescript
import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { LoggingInterceptor } from '../common/interceptors/logging.interceptor';

@Controller('reports')
@UseInterceptors(LoggingInterceptor) // Áp dụng ghi log hiệu năng riêng cho Controller này
export class ReportController {
  @Get()
  getReport() {
    return { data: 'Báo cáo học tập học kỳ' };
  }
}
```
