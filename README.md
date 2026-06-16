# VDT - EduTranscript

Hệ thống quản lý học bạ và điểm số học sinh trực tuyến (Student Academic Record Management System) được phát triển trong khuôn khổ chương trình đào tạo VDT. Dự án hỗ trợ số hóa quy trình nhập điểm, phê duyệt và tổng hợp kết quả học tập tại các trường THPT.

---

## 🛠️ Công nghệ sử dụng

Hệ thống được phát triển theo mô hình Client-Server chia tách rõ ràng:

### 1. Frontend (Next.js App)
- **Framework**: Next.js 16 (React 19) với App Router.
- **Styling**: Tailwind CSS v4 (Sử dụng hệ thống tiện ích tối giản, hiện đại).
- **UI Components**: Shadcn UI, Base UI React, Lucide React (Bộ icon tối giản).
- **State & Validation**: Zod (Kiểm thực dữ liệu biểu mẫu), Axios (Giao tiếp HTTP).
- **Visualization**: Recharts (Vẽ biểu đồ thống kê hiệu năng học tập).

### 2. Services & API Gateway (Backend NestJS)
- **Framework**: NestJS (Node.js framework viết bằng TypeScript).
- **API Documentation**: OpenAPI / Swagger (`@nestjs/swagger`) được cấu hình tại `/api/docs`.
- **Security & Auth**: JWT (JSON Web Token) quản lý qua HttpOnly Cookie để chống tấn công XSS, cơ chế Blacklist Token thu hồi phiên đăng nhập khi logout.
- **Validation**: `class-validator` & `class-transformer` để lọc dữ liệu đầu vào.

### 3. Database
- **DBMS**: PostgreSQL.
- **ORM**: Prisma client (Hỗ trợ cấu hình schema trực quan, tự động tạo migrations).

---

## 📁 Cấu trúc thư mục

Dự án được cấu trúc thành hai phân vùng chính: `frontend` và `backend`.

```plaintext
VDT-EduTranscript/
├── backend/                  # NestJS API Server
│   ├── prisma/               # Cấu hình database schema & migrations
│   │   └── schema.prisma     # Định nghĩa các model cơ sở dữ liệu
│   ├── src/
│   │   ├── auth/             # Module xác thực & phân quyền (JWT, cookie, guards)
│   │   ├── common/           # Bộ lọc lỗi, guards, decorators, enum toàn cục
│   │   ├── controllers/      # Lớp tiếp nhận request (REST Controllers)
│   │   ├── dtos/             # Data Transfer Objects xác thực dữ liệu đầu vào
│   │   ├── repositories/     # Lớp truy vấn database (sử dụng Prisma)
│   │   ├── services/         # Lớp xử lý logic nghiệp vụ chính
│   │   ├── ws/               # Module hỗ trợ WebSockets (nếu có)
│   │   ├── app.module.ts     # Module gốc của ứng dụng
│   │   └── main.ts           # Điểm khởi chạy của API server
│   ├── .env                  # Lưu trữ biến môi trường backend (port, db connection...)
│   └── package.json
│
├── frontend/                 # Next.js Web Application
│   ├── app/                  # Pages & Routing (Next.js App Router)
│   │   ├── teacher/          # Dashboard & sổ điểm dành cho giáo viên
│   │   ├── layout.tsx        # Bố cục giao diện chung
│   │   └── page.tsx          # Trang chủ ứng dụng
│   ├── components/           # Các component dùng chung & UI elements (Shadcn)
│   ├── hooks/                # Custom hooks (ví dụ: use-mobile.ts)
│   ├── lib/                  # Thư viện dùng chung (utils, axios...)
│   ├── schemas/              # Zod validation schemas
│   ├── services/             # Lớp gọi API gọi sang Backend
│   ├── utils/                # Axios instance cấu hình CORS & baseURL
│   ├── package.json
│   └── tsconfig.json
```

---

## ⚙️ Yêu cầu cài đặt

Trước khi bắt đầu, hãy đảm bảo máy tính của bạn đã cài đặt các công cụ sau:
1. **Node.js** (Phiên bản khuyến nghị: v18 trở lên).
2. **PostgreSQL** (Có thể chạy trực tiếp hoặc qua Docker Container).
3. **Trình quản lý gói**: `npm` (mặc định đi kèm Node.js) hoặc `pnpm` / `yarn`.

---

## 🚀 Hướng dẫn khởi chạy nhanh

### Bước 1: Khởi động Database & Backend
1. Di chuyển vào thư mục backend:
   ```bash
   cd backend
   ```
2. Cài đặt các gói phụ thuộc:
   ```bash
   npm install
   ```
3. Tạo file cấu hình môi trường `.env` dựa theo file mẫu và điền thông tin kết nối database của bạn:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/vdt_db?schema=public"
   JWT_SECRET="your-super-secret-key"
   JWT_EXPIRES_IN="8h"
   COOKIE_SECRET="your-cookie-secret"
   PORT=5000
   ```
4. Thực thi migrations để đồng bộ cấu trúc database từ Prisma vào PostgreSQL:
   ```bash
   npx prisma migrate dev --name init
   ```
5. Khởi chạy API Server ở chế độ phát triển (Watch mode):
   ```bash
   npm run start:dev
   ```

### Bước 2: Khởi động Frontend
1. Mở một terminal mới và di chuyển vào thư mục frontend:
   ```bash
   cd frontend
   ```
2. Cài đặt các gói phụ thuộc:
   ```bash
   npm install
   ```
3. Khởi chạy ứng dụng Frontend ở chế độ phát triển:
   ```bash
   npm run dev
   ```

---

## 🔄 Hướng dẫn thay đổi Cổng chạy (Ports)

Để tránh xung đột cổng hoặc chạy trên các môi trường khác nhau, bạn có thể thay đổi port tùy ý:

### 1. Thay đổi cổng Backend
- Mở file `backend/.env` và thay đổi giá trị của biến `PORT` (Ví dụ: chuyển sang `5000` hoặc `8080`).
- Nếu thay đổi cổng backend, hãy cập nhật lại:
  - Cổng gọi API tại `frontend/utils/axiosInstance.ts` ở dòng cấu hình `baseURL` (Ví dụ: `http://localhost:5000/api/v1`).

### 2. Thay đổi cổng Frontend
- Mặc định Next.js chạy trên cổng `3000`. Bạn có thể chỉ định cổng chạy tùy ý bằng cách thêm tham số `-p` hoặc `--port` trong câu lệnh chạy dev.
- Cập nhật file `frontend/package.json`:
  ```json
  "scripts": {
    "dev": "next dev --port 8000"
  }
  ```
- Đồng thời, hãy cập nhật cổng frontend này trong cấu hình CORS của Backend tại `backend/src/main.ts` để tránh lỗi chặn kết nối chéo trang:
  ```typescript
  app.enableCors({
    origin: 'http://localhost:8000', // Khớp với port mới của frontend
    credentials: true,
  });
  ```

---

## 🔗 Các địa chỉ URL sau khi chạy

Sau khi ứng dụng đã khởi động thành công với cấu hình mặc định (Backend: `8080` / Frontend: `3000`), các đường dẫn truy cập bao gồm:

| Thành phần | URL mặc định | Mô tả |
| :--- | :--- | :--- |
| **Frontend Web App** | `http://localhost:3000` | Giao diện đăng nhập, sổ điểm và tổng kết học bạ |
| **API Gateway (Backend)** | `http://localhost:8080` | Điểm truy cập API gốc |
| **Health Check API** | `http://localhost:8080/` | Kiểm tra trạng thái hoạt động của Backend (Trả về "Hello World") |
| **Tài liệu API (Swagger)** | `http://localhost:8080/api/docs` | Swagger UI trực quan hóa danh sách các endpoints |

---

## 👥 Tài khoản Demo

Hiện tại, hệ thống hỗ trợ 3 vai trò người dùng chính để mô phỏng quy trình học đường:

1. **Admin (Quản trị viên)**: Quyền cấu hình hệ thống, tạo tài khoản giáo viên và danh mục lớp học ban đầu.
2. **Teacher (Giáo viên)**: Phân quyền chi tiết thành:
   - *Giáo viên Chủ nhiệm (GVCN)*: Có quyền verify sổ điểm của lớp chủ nhiệm và tổng kết học lực học sinh.
   - *Giáo viên Bộ môn (GVBM)*: Chỉ có quyền nhập và import điểm cho môn học được phân công.
3. **Student (Học sinh)**: Quyền xem bảng điểm học tập trực tuyến cá nhân.

> 📝 **Lưu ý**: Danh sách tài khoản demo cụ thể cùng mật khẩu sẽ được cập nhật/thêm sau qua database seed script hoặc công cụ quản trị dữ liệu.

---

## 📈 Quy trình nghiệp vụ chính (Luồng Demo)

Ứng dụng mô phỏng quy trình nhập điểm học tập và nhận xét tại trường học qua 5 bước chính:

```mermaid
graph TD
    A[Bước 1: GVCN Upload danh sách HS] --> B[Bước 2: Cấu hình môn học & Phân công GVBM]
    B --> C[Bước 3: GVBM nhập điểm & Upload minh chứng bài thi]
    C --> D[Bước 4: GVCN kiểm tra & Phê duyệt bảng điểm]
    D --> E[Bước 5: Tự động tính điểm trung bình & Đánh giá xếp loại]
```

### Chi tiết các bước quy trình:

1. **Bước 1: Khởi tạo danh sách lớp học**
   - Giáo viên chủ nhiệm (GVCN) tải lên 1 file Excel biểu mẫu chứa danh sách họ tên và thông tin học sinh theo năm học.
   - Hệ thống tự động phân tách và lưu dữ liệu vào các bảng tương ứng trong cơ sở dữ liệu (`Students` - học sinh, `Classes` - lớp học, `AcademicYears` - niên khóa).

2. **Bước 2: Cấu hình chương trình giảng dạy**
   - Hệ thống cho phép cấu hình danh mục các môn học tương ứng của lớp học tại mỗi năm học.
   - Phân công giáo viên bộ môn phụ trách giảng dạy và nhập điểm cho môn học đó (`SubjectAssignment`).

3. **Bước 3: Nhập điểm và tải lên minh chứng**
   - Giáo viên bộ môn (GVBM) truy cập giao diện web nhập điểm thủ công hoặc chiết xuất danh sách lớp ra Excel để nhập điểm offline, sau đó import ngược lại hệ thống.
   - Với mỗi học sinh, GVBM có thể tải lên file ảnh hoặc PDF minh chứng bài thi đi kèm đầu điểm (`FrequentScore`, `ScoreProof`).

4. **Bước 4: Kiểm tra và xác nhận điểm số**
   - Chỉ giáo viên chủ nhiệm mới có thẩm quyền kiểm tra dữ liệu điểm số của tất cả các môn học trong lớp do mình phụ trách.
   - GVCN tiến hành rà soát và nhấn nút Xác nhận (Verify) kết quả để khóa sổ điểm tạm thời (`SubjectGradebook` chuyển trạng thái sang `APPROVED`).

5. **Bước 5: Tổng kết kết quả và xuất học bạ**
   - Sau khi GVCN hoàn tất xác nhận tất cả các môn, hệ thống tự động tính toán Điểm trung bình học kỳ/năm học và đánh giá xếp loại học lực của học sinh (`StudentTermSummary`, `StudentYearSummary`).
   - Kết quả hiển thị trực quan cho học sinh/phụ huynh xem trực tuyến và hỗ trợ xuất file Excel bảng điểm tổng hợp của từng học sinh.
