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

### 4. Containerization & Testing
- **Containerization**: Docker & Docker Compose (Chuẩn hóa môi trường chạy).
- **Performance Testing**: Apache JMeter (Đo tải và đánh giá hiệu năng hệ thống).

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
3. Tạo file cấu hình môi trường `.env` trong thư mục `backend/` dựa theo file mẫu [backend/.env.example](backend/.env.example) và điều chỉnh các giá trị phù hợp với cấu hình database, cổng chạy và các khóa bí mật của bạn.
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
- Mở file `backend/.env` và thay đổi giá trị của biến `PORT` (Mặc định: `8080`).
- Nếu thay đổi cổng backend, hãy cập nhật lại:
  - Cổng gọi API tại `frontend/utils/axiosInstance.ts` ở dòng cấu hình `baseURL` (Ví dụ: `http://localhost:<PORT>/api/v1`).

### 2. Thay đổi cổng Frontend
- Mặc định ứng dụng chạy trên cổng `5173`. Bạn có thể chỉ định cổng chạy tùy ý bằng cách thay đổi cổng trong câu lệnh chạy dev.
- Cập nhật file `frontend/package.json`:
  ```json
  "scripts": {
    "dev": "next dev --port 8000"
  }
  ```
- Đồng thời, hãy cập nhật cổng frontend mới này trong cấu hình CORS của Backend tại `backend/src/main.ts` hoặc qua biến môi trường `BACKEND_CORS_ORIGINS` để tránh lỗi chặn kết nối chéo trang (CORS).

---

## 🔗 Các địa chỉ URL sau khi chạy

Sau khi ứng dụng đã khởi động thành công với cấu hình mặc định (Backend: `8080` / Frontend: `5173`), các đường dẫn truy cập bao gồm:

| Thành phần | URL mặc định | Mô tả |
| :--- | :--- | :--- |
| **Frontend Web App** | `http://localhost:5173` | Giao diện đăng nhập, sổ điểm và tổng kết học bạ |
| **API Gateway (Backend)** | `http://localhost:8080` | Điểm truy cập API gốc |
| **Health Check API** | `http://localhost:8080/` | Kiểm tra trạng thái hoạt động của Backend (Trả về "Hello World") |
| **Tài liệu API (Swagger)** | `http://localhost:8080/api/docs` | Swagger UI trực quan hóa danh sách các endpoints |

---

## 👥 Tài khoản Demo

Hệ thống hỗ trợ 3 vai trò người dùng chính với thông tin đăng nhập demo như sau:

1. **Admin (Quản trị viên)**:
   - Tài khoản: `adminTest`
   - Mật khẩu: `admin123@`
2. **Teacher (Giáo viên)**:
   - Tài khoản: `teacherTest`
   - Mật khẩu: `teacher123@`
   - Phân quyền:
     - *Giáo viên Chủ nhiệm (GVCN)*: Có quyền xác xác nhận (verify) sổ điểm của lớp chủ nhiệm và tổng kết học lực.
     - *Giáo viên Bộ môn (GVBM)*: Chỉ có quyền nhập và import điểm cho môn học được phân công.
3. **Student (Học sinh)**:
   - Tài khoản: `studentTest`
   - Mật khẩu: `student123@`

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

---

## 🐳 Triển khai nhanh bằng Docker Compose

Dự án hỗ trợ đóng gói và chạy nhanh toàn bộ các dịch vụ (PostgreSQL, NestJS API Server, Next.js Web App) bằng Docker Compose.

1. **Chuẩn bị file cấu hình**:
   Tạo file `.env.docker` tại thư mục gốc dựa theo mẫu cấu hình các biến môi trường cần thiết.
2. **Khởi chạy toàn bộ hệ thống**:
   ```bash
   docker-compose --env-file .env.docker up --build -d
   ```
3. **Truy cập các dịch vụ**:
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:8080`
   - Database PostgreSQL: Cổng `4757` trên localhost

---

## 📊 Kiểm thử hiệu năng (JMeter Performance Testing)

Thư mục [jmeter/](jmeter) cung cấp kịch bản kiểm thử tải hệ thống bằng Apache JMeter:

- **Kịch bản test**: [edutranscript_test_plan.jmx](jmeter/edutranscript_test_plan.jmx) giả lập các luồng đăng nhập, lấy thông tin cá nhân và tải danh sách lớp học.
- **Thực thi test**:
  - Đảm bảo máy đã cài đặt Apache JMeter và cấu hình CLI sẵn sàng trong biến môi trường `PATH`.
  - Trên Linux/macOS:
    ```bash
    ./jmeter/run-tests.sh
    ```
  - Trên Windows (PowerShell):
    ```powershell
    ./jmeter/run-tests.ps1
    ```
- **Kết quả**: Báo cáo dashboard dạng HTML trực quan được xuất tự động tại thư mục [jmeter/dashboard-report/index.html](jmeter/dashboard-report/index.html).
