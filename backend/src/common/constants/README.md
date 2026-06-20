# Constants Module

Thư mục `constants` chứa tất cả các hằng số tĩnh (static constants) được sử dụng trên toàn hệ thống backend của dự án **VDT-EduTranscript**. Việc tập trung các hằng số tại đây giúp code dễ bảo trì hơn, tránh việc sử dụng "magic numbers" hoặc "magic strings" trong logic nghiệp vụ.

---

## 📂 Cấu trúc Đề xuất

Khi mở rộng dự án, các hằng số nên được phân chia thành các file chuyên biệt theo mục đích sử dụng:

```plaintext
constants/
├── README.md             # Tài liệu này
├── system.constants.ts   # Hằng số cấu hình hệ thống (API Prefix, Pagination, v.v.)
├── auth.constants.ts     # Hằng số bảo mật & xác thực (JWT Keys, Expiration times, Metadata keys)
└── business.constants.ts # Hằng số quy định nghiệp vụ học bạ (Thang điểm, Giới hạn điểm)
```

---

## 🛠️ Quy định & Best Practices

1. **Naming Convention**: 
   - Đặt tên hằng số bằng kiểu **UPPER_SNAKE_CASE** (ví dụ: `MAX_SCORE_VALUE`, `DEFAULT_PAGE_LIMIT`).
2. **Type Safety**:
   - Sử dụng từ khóa `as const` trong TypeScript để đảm bảo tính bất biến (read-only) của đối tượng và giữ nguyên kiểu chữ literal.
3. **Phân biệt Constants với Environment Variables (`.env`)**:
   - **Environment Variables**: Dành cho các cấu hình thay đổi theo môi trường triển khai (Database URL, Secret Key thực tế, Port server).
   - **Constants**: Dành cho cấu hình tĩnh của mã nguồn, ít thay đổi và không mang tính bảo mật cao (Hằng số nghiệp vụ, Số lượng bản ghi phân trang mặc định).

---

## 💻 Ví dụ Triển khai & Sử dụng

### 1. File định nghĩa: `business.constants.ts`
```typescript
/**
 * Hằng số cấu hình các quy định nghiệp vụ học bạ
 */
export const ACADEMIC_RULES = {
  SCORE: {
    MIN_VALUE: 0.0,
    MAX_VALUE: 10.0,
    PRECISION: 1, // Làm tròn đến 1 chữ số thập phân
  },
  SUBJECTS: {
    MAX_FREQUENT_SCORES: 5, // Tối đa 5 đầu điểm thường xuyên
  },
} as const;
```

### 2. File định nghĩa: `auth.constants.ts`
```typescript
export const AUTH_CONSTANTS = {
  // Key dùng để gắn metadata bypass auth trong Decorator @Public()
  IS_PUBLIC_KEY: 'isPublic',
  // Key dùng để gắn quyền truy cập trong Decorator @Roles()
  ROLES_KEY: 'roles',
  // Thời gian hết hạn mặc định
  JWT_EXPIRES_IN: '1d',
} as const;
```

### 3. Ví dụ sử dụng trong Service (`student-grade.service.ts`)
```typescript
import { Injectable, BadRequestException } from '@nestjs/common';
import { ACADEMIC_RULES } from '../common/constants/business.constants';

@Injectable()
export class StudentGradeService {
  validateScore(score: number): void {
    if (score < ACADEMIC_RULES.SCORE.MIN_VALUE || score > ACADEMIC_RULES.SCORE.MAX_VALUE) {
      throw new BadRequestException(
        `Điểm số phải nằm trong khoảng từ ${ACADEMIC_RULES.SCORE.MIN_VALUE} đến ${ACADEMIC_RULES.SCORE.MAX_VALUE}`,
      );
    }
  }
}
```
