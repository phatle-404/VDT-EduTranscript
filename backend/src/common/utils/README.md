# Utils Module

Thư mục `utils` chứa các hàm tiện ích trợ giúp (utility/helper functions) dùng chung trên toàn hệ thống backend. Các hàm này được thiết kế theo dạng hàm thuần túy (pure functions) để dễ dàng kiểm thử và tái sử dụng.

---

## 📂 Các Utilities Đề xuất & Triển khai

### 1. `hash.util.ts` (Mã hóa và Kiểm tra Mật khẩu)
**Mục đích**: Cung cấp các phương thức để băm mật khẩu khi đăng ký người dùng mới và so khớp mật khẩu khi đăng nhập nhằm đảm bảo an toàn bảo mật dữ liệu.

*Triển khai:*
```typescript
import * as bcrypt from 'bcrypt';

export class HashUtil {
  private static readonly SALT_ROUNDS = 10;

  /**
   * Băm chuỗi mật khẩu dạng plain text thành chuỗi đã mã hóa bảo mật
   */
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * So sánh mật khẩu nhập vào với mã băm lưu trữ trong cơ sở dữ liệu
   */
  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
```

### 2. `string.util.ts` (Tạo Mã số Học sinh / Giáo viên tự động)
**Mục đích**: Sinh tự động mã số định danh duy nhất cho Học sinh (ví dụ: `HS-2026-0001`) hoặc Giáo viên (`GV-2026-0001`) dựa trên năm học hiện tại và số thứ tự tự tăng.

*Triển khai:*
```typescript
export class StringUtil {
  /**
   * Tạo mã số định danh tự động theo định dạng: {PREFIX}-{YEAR}-{INDEX}
   * Ví dụ: generateCode('HS', 2026, 42) => 'HS-2026-0042'
   */
  static generateAcademicCode(prefix: 'HS' | 'GV', year: number, currentIndex: number): string {
    const paddedIndex = String(currentIndex).padStart(4, '0');
    return `${prefix}-${year}-${paddedIndex}`;
  }

  /**
   * Sinh chuỗi ngẫu nhiên (UUID hoặc chuỗi ký tự) cho token kích hoạt tài khoản
   */
  static generateRandomString(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}
```

### 3. `date.util.ts` (Xử lý Ngày tháng & Học kỳ)
**Mục đích**: Tính toán học kỳ hiện tại hoặc năm học hiện hành từ ngày tháng thực tế.

---

## 🛠️ Quy định & Best Practices

1. **Hàm thuần túy (Pure Functions)**:
   - Các utility function nên là stateless (không giữ trạng thái nội bộ), không gọi trực tiếp Database hay ghi file hệ thống mà chỉ xử lý dữ liệu đầu vào và trả về đầu ra tương ứng. Điều này giúp viết Unit Tests rất đơn giản.
2. **Không phụ thuộc vào NestJS Container**:
   - Tránh import các class được gắn `@Injectable()` hay các thành phần của NestJS Core vào thư mục `utils`. Utilities nên độc lập và có thể chạy được ở mọi môi trường JS/TS thuần túy.
3. **Quản lý Import**:
   - Xuất khẩu (export) các helper theo dạng static method của Class (như ví dụ trên) hoặc xuất khẩu các hàm riêng lẻ (named exports) tùy theo sở thích của dự án, nhưng cần đồng nhất.
