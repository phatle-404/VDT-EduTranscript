# Kế hoạch sắp xếp cấu trúc Thư mục & Tập tin (Restructure Folders)

Tài liệu này đề xuất và lập kế hoạch tái cấu trúc thư mục của dự án **VDT-EduTranscript** (bao gồm cả `frontend` và `backend`) nhằm giải quyết tình trạng lộn xộn, tăng tính module hóa, dễ bảo trì và tuân thủ các best practices mới nhất.

---

## 🏗️ Phân tích Cấu trúc Hiện tại & Các vấn đề

### 1. Backend (`backend/src/`)
* **Kiểu cấu trúc:** Layer-based (phân lớp phẳng). Tất cả controllers ở `controllers/`, services ở `services/`, repositories ở `repositories/`, dtos ở `dtos/`.
* **Vấn đề:**
  * Mỗi khi phát triển hoặc chỉnh sửa một tính năng (ví dụ: `admin-class`), lập trình viên phải mở và chỉnh sửa file ở 4 thư mục khác nhau. Điều này gây khó khăn trong việc định vị và tăng tải nhận thức (cognitive load).
  * Đăng ký module toàn cục trong `app.module.ts` thông qua việc gộp các mảng controllers/services/repositories thay vì chia nhỏ thành các module độc lập. Điều này đi ngược lại nguyên lý module hóa của NestJS.

### 2. Frontend (`frontend/`)
* **Kiểu cấu trúc:** Flat source folders nằm ngay tại thư mục gốc. Các thư mục `app`, `components`, `constants`, `contexts`, `enums`, `hooks`, `lib`, `schemas`, `services`, `types`, `utils` đều nằm ở thư mục root của frontend.
* **Vấn đề:**
  * Làm thư mục gốc bị quá tải với 11 thư mục source code xen lẫn với các file cấu hình như `tsconfig.json`, `next.config.ts`, `Dockerfile`, `package.json`.
  * Không sử dụng thư mục `src/`, vốn là tiêu chuẩn khuyến nghị của Next.js để phân tách rõ ràng cấu hình dự án và mã nguồn ứng dụng.
  * File `proxy.ts` nằm ở root frontend nhưng không được khai báo hay chạy như Next.js middleware (middleware tiêu chuẩn phải tên là `middleware.ts`).

---

## 🎯 Cấu trúc Đề xuất Mới

### 1. Backend (`backend/src/`) - Chuyển sang Feature-Module-Based Structure
Chúng ta sẽ gom nhóm toàn bộ các file liên quan đến một đối tượng/tính năng vào một thư mục module duy nhất trong `modules/`.

```plaintext
backend/src/
├── app.controller.ts
├── app.module.ts
├── app.service.ts
├── main.ts
├── common/                 # Giữ nguyên: guards, decorators, filters, interceptors chung
├── prisma/                 # Giữ nguyên: PrismaModule & PrismaService
└── modules/                # Thư mục chứa các module tính năng
    ├── auth/
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   ├── auth.module.ts  # Đăng ký riêng cho Auth
    │   └── dto/
    │       └── login.dto.ts
    ├── user/
    │   ├── user.controller.ts
    │   ├── user.service.ts
    │   ├── user.repository.ts
    │   ├── user.module.ts
    │   └── dto/
    │       └── user.dto.ts
    ├── admin-class/
    │   ├── admin-class.controller.ts
    │   ├── admin-class.service.ts
    │   ├── admin-class.repository.ts
    │   ├── admin-class.module.ts
    │   └── dto/
    │       └── admin-class.dto.ts
    ├── gradebook/ ...      # Các module khác tương tự
    ├── student-list/ ...
    ├── student-monitoring/ ...
    └── teacher-book/ ...
```

### 2. Frontend (`frontend/`) - Gom nguồn vào thư mục `src/`
Next.js hỗ trợ thư mục `src/` mặc định. Khi chuyển toàn bộ source folders vào `src/`, thư mục gốc sẽ cực kỳ gọn gàng.

```plaintext
frontend/
├── Dockerfile
├── next.config.ts
├── package.json
├── tsconfig.json
├── postcss.config.mjs
├── public/                 # Giữ nguyên ở root (bắt buộc đối với Next.js)
└── src/                    # Chứa toàn bộ source code
    ├── app/                # Di chuyển vào trong src
    ├── components/         # Di chuyển vào trong src
    ├── constants/          # Di chuyển vào trong src
    ├── contexts/           # Di chuyển vào trong src
    ├── enums/              # Di chuyển vào trong src
    ├── hooks/              # Di chuyển vào trong src
    ├── lib/                # Di chuyển vào trong src
    ├── schemas/            # Di chuyển vào trong src
    ├── services/           # Di chuyển vào trong src
    ├── types/              # Di chuyển vào trong src
    └── utils/              # Di chuyển vào trong src
```

---

## 🛠️ Kế hoạch Thực hiện chi tiết (Step-by-Step)

### Bước 1: Chuẩn bị Git Branch
Tạo và chuyển sang một nhánh mới tên là `feature/restructure-folders` để tránh ảnh hưởng đến nhánh chính.
```bash
git checkout -b feature/restructure-folders
```

### Bước 2: Tái cấu trúc Frontend (Rủi ro thấp)
1. Tạo thư mục `frontend/src`.
2. Di chuyển các thư mục sau vào `frontend/src/`:
   `app`, `components`, `constants`, `contexts`, `enums`, `hooks`, `lib`, `schemas`, `services`, `types`, `utils`.
3. Cập nhật file cấu hình `frontend/tsconfig.json`:
   ```json
   "paths": {
     "@/*": ["./src/*"]
   }
   ```
4. Xác minh và làm rõ về file `proxy.ts`: Hỏi ý kiến người dùng xem có muốn đổi tên thành `middleware.ts` hay đây là file thừa.
5. Cập nhật `Dockerfile` của frontend (nếu có tham chiếu trực tiếp đến các thư mục nguồn ở root).
6. Chạy thử build frontend: `npm run build` để đảm bảo không lỗi import.

### Bước 3: Tái cấu trúc Backend (Rủi ro trung bình)
Do backend NestJS có nhiều mối liên kết chéo và sử dụng import tương đối (`../`), việc di chuyển cần làm từng bước:
1. Tạo thư mục `backend/src/modules`.
2. Di chuyển từng nhóm file vào các thư mục module riêng (ví dụ: nhóm `auth`, nhóm `user`, nhóm `admin-class`, v.v.).
3. Ở mỗi module mới, tạo file `.module.ts` (ví dụ: `admin-class.module.ts`) để khai báo `controllers`, `providers` (gồm Service và Repository) và `exports` của module đó.
4. Cập nhật đường dẫn import trong các file đã di chuyển (sửa lỗi tương đối từ `../services` thành `./`).
5. Đăng ký các module mới vào `app.module.ts` và loại bỏ các mảng import phẳng như `...CONTROLLERS`, `...SERVICES` ở root cũ.
6. Chạy kiểm tra lint và build backend: `npm run build` sau khi di chuyển mỗi module lớn để phát hiện lỗi sớm.

---

## 🧪 Kế hoạch Xác minh (Verification Plan)

### Thử nghiệm tự động (Automated Verification)
1. **Frontend:**
   ```bash
   cd frontend
   npm run build
   ```
2. **Backend:**
   ```bash
   cd backend
   npm run build
   ```
3. **Chạy checklist dự án:**
   ```bash
   python .agents/scripts/checklist.py .
   ```

### Thử nghiệm thủ công (Manual Verification)
1. Khởi chạy dev server của cả frontend và backend.
2. Kiểm thử đăng nhập và truy cập trang dashboard của các role Admin, Teacher và Student để đảm bảo mọi luồng API và điều hướng trang (routing) vẫn hoạt động hoàn hảo.

---

## ✅ PHASE X COMPLETE
- Lint: ✅ Pass
- Security: ✅ No critical issues
- Build: ✅ Success
- Date: 2026-07-04
