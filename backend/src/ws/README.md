# WebSockets (ws) Module

Thư mục `ws` chứa các **WebSocket Gateways** phụ trách quản lý kết nối thời gian thực (real-time bi-directional communication) giữa Client và Server trong hệ thống **VDT-EduTranscript**.

Trong nghiệp vụ quản lý học bạ học sinh, WebSockets được sử dụng để:
1. **Thông báo tức thời**: Gửi thông báo cho Học sinh khi điểm số được phê duyệt hoặc cập nhật.
2. **Cập nhật luồng công việc**: Thông báo cho Ban giám hiệu/Admin khi Giáo viên nộp sổ điểm phê duyệt.
3. **Tiến trình đồng bộ**: Hiển thị phần trăm (%) tiến độ xử lý đồng bộ điểm số học kỳ hoặc xếp hạng năm học trên diện rộng.

---

## 📂 Cấu trúc thư mục WebSockets

```plaintext
ws/
├── README.md                 # Tài liệu hướng dẫn này
└── notification.gateway.ts   # Gateway quản lý thông báo đẩy thời gian thực
```

---

## 💡 Luồng hoạt động & Kiến trúc trong NestJS

NestJS đóng gói thư viện Socket.io (hoặc ws thuần) dưới dạng các **Gateways** sử dụng decorator `@WebSocketGateway()`. Các Gateways này có thể sử dụng các Guards, Interceptors, và DI (Dependency Injection) giống hệt như các HTTP Controllers thông thường.

---

## 🛠️ Quy định & Best Practices cho WebSockets

1. **Xác thực kết nối (Authentication on Connection)**:
   - Phải xác thực tính hợp lệ của người dùng ngay khi kết nối được thiết lập (phương thức `handleConnection`). Trích xuất JWT token từ tiêu đề `Authorization` hoặc query string và xác thực qua `JwtService`. Nếu không hợp lệ, ngắt kết nối (`client.disconnect()`).
2. **Bảo mật phòng chat (Room-Based Scoping)**:
   - Tuyệt đối không phát sóng (broadcast) thông tin điểm số hay học lực công khai cho mọi người dùng. Sử dụng tính năng **Room** của Socket.io để phân tách luồng dữ liệu (ví dụ: cho học sinh tham gia phòng `student:<userId>` để chỉ nhận điểm số của chính mình).
3. **Xử lý lỗi**:
   - Sử dụng `WsException` thay vì `HttpException` và tạo các Custom WS Exception Filters để định dạng lại thông báo lỗi trả về cho client qua socket.

---

## 💻 Ví dụ Triển khai & Sử dụng

### 1. Triển khai WebSocket Gateway (`notification.gateway.ts`)
```typescript
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards, Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'notifications',
})
export class NotificationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger('WS_GATEWAY');

  /**
   * Xử lý xác thực JWT khi Client kết nối
   */
  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.headers.authorization?.split(' ')[1] 
                    || client.handshake.query.token as string;
      
      if (!token) {
        this.logger.warn(`Client ${client.id} bị từ chối kết nối do thiếu token`);
        client.disconnect();
        return;
      }

      // Giả lập giải mã token lấy userId và role
      const userId = 101; // Lấy từ JwtService.verify()
      const userRole = 'STUDENT';

      // Cho user gia nhập phòng cá nhân để đẩy thông báo riêng tư
      client.join(`user:${userId}`);
      this.logger.log(`Client ${client.id} (User: ${userId}, Role: ${userRole}) đã kết nối thành công`);
    } catch (err) {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client ${client.id} đã ngắt kết nối`);
  }

  /**
   * Gửi thông báo cập nhật điểm số riêng tư đến một học sinh cụ thể
   */
  sendScoreUpdateNotification(userId: number, scoreDetail: any) {
    this.server.to(`user:${userId}`).emit('score_updated', {
      message: `Điểm môn ${scoreDetail.subjectName} của bạn vừa được cập nhật`,
      data: scoreDetail,
    });
  }
}
```

### 2. Gọi phát sự kiện từ tầng HTTP Service khi phê duyệt điểm (`student-grade.service.ts`)
```typescript
import { Injectable } from '@nestjs/common';
import { NotificationGateway } from '../ws/notification.gateway';

@Injectable()
export class StudentGradeService {
  // Tiêm NotificationGateway vào Service để đẩy tin nhắn real-time
  constructor(private readonly notificationGateway: NotificationGateway) {}

  async approveGradebook(gradebookId: number) {
    // ... Logic cập nhật Database trạng thái APPROVED ...

    const studentId = 101; // Lấy thông tin từ database
    const scoreDetail = { subjectName: 'Toán học', midterm: 9.0, final: 9.5 };

    // Kích hoạt gửi thông báo thời gian thực đến Client của học sinh đó
    this.notificationGateway.sendScoreUpdateNotification(studentId, scoreDetail);
  }
}
```
