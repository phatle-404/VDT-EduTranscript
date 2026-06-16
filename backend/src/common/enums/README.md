# Enums Module

Thư mục `enums` chứa các TypeScript Enums dùng chung cho toàn bộ backend, nhằm định nghĩa danh sách các giá trị giới hạn cố định, tăng tính nhất quán và dễ đọc cho mã nguồn.

---

## 📂 Các nhóm Enums trong Hệ thống

Hệ thống quản lý học bạ sử dụng hai nhóm enums chính:

### 1. Enums Nghiệp vụ (Định nghĩa trong cơ sở dữ liệu qua Prisma)
Các enum này được tự động tạo ra bởi Prisma Client từ file `schema.prisma`. Bạn nên import trực tiếp chúng từ `@prisma/client` để đảm bảo đồng bộ hóa hoàn toàn với Database Schema:

- `UserRole`: Quyền hạn người dùng (`ADMIN`, `TEACHER`, `STUDENT`).
- `Gender`: Giới tính (`MALE`, `FEMALE`, `OTHER`).
- `StudentStatus`: Trạng thái học sinh (`ACTIVE`, `TRANSFERRED_OUT`, `DROPPED`, `GRADUATED`).
- `SemesterName`: Học kỳ (`SEMESTER_1`, `SEMESTER_2`).
- `GradeLevel`: Khối lớp (`GRADE_10`, `GRADE_11`, `GRADE_12`).
- `GradebookStatus`: Trạng thái sổ điểm (`DRAFT`, `PENDING`, `APPROVED`, `REJECTED`).
- `AcademicRank`: Xếp loại học lực (`EXCELLENT`, `GOOD`, `FAIR`, `PASS`, `FAIL`).

### 2. Enums Kỹ thuật (Tự định nghĩa trong thư mục này)
Dành cho logic ứng dụng, xử lý lỗi hoặc phân trang, tìm kiếm:

- `SortOrder`: Hướng sắp xếp dữ liệu (`ASC`, `DESC`).
- `ErrorCode`: Mã lỗi nghiệp vụ hệ thống dùng để trả về cho Client.

---

## 🛠️ Quy định & Best Practices

1. **Sử dụng String Enums thay vì Numeric Enums**:
   - Luôn sử dụng String Enums (ví dụ: `ADMIN = 'ADMIN'`) vì khi serialize ra JSON gửi về Client, giá trị dạng chuỗi sẽ tự giải thích (self-documenting) tốt hơn dạng số (0, 1, 2).
2. **Validator DTO**:
   - Khi định nghĩa DTO, sử dụng decorator `@IsEnum(Enum)` của thư viện `class-validator` để kiểm tra tính hợp lệ dữ liệu đầu vào.

---

## 💻 Ví dụ Triển khai & Sử dụng

### 1. Triển khai Enum kỹ thuật (`error-code.enum.ts`)
```typescript
export enum ErrorCode {
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  GRADEBOOK_ALREADY_APPROVED = 'GRADEBOOK_ALREADY_APPROVED',
  SCORE_OUT_OF_RANGE = 'SCORE_OUT_OF_RANGE',
  UNAUTHORIZED_ACCESS = 'UNAUTHORIZED_ACCESS',
}
```

### 2. Sử dụng Enum trong Validation DTO (`create-user.dto.ts`)
```typescript
import { IsString, IsEnum, MinLength } from 'class-validator';
import { UserRole } from '@prisma/client'; // Import enum nghiệp vụ từ Prisma

export class CreateUserDto {
  @IsString()
  username: string;

  @IsEnum(UserRole, {
    message: 'Vai trò phải là ADMIN, TEACHER hoặc STUDENT',
  })
  role: UserRole;
}
```

### 3. Sử dụng Enum trong Exception handling
```typescript
import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../common/enums/error-code.enum';

export class BusinessException extends HttpException {
  constructor(errorCode: ErrorCode, status: HttpStatus) {
    super({
      statusCode: status,
      errorCode: errorCode,
      message: `Lỗi nghiệp vụ hệ thống: ${errorCode}`
    }, status);
  }
}
```
