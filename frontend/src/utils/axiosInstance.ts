import axios from "axios";
import { toast } from "sonner";

let isRedirectingToLogin = false;

// Tạo instance của Axios
const axiosInstance = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080/api/v1",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Hỗ trợ gửi/nhận cookie (JWT secure cookie)
});

// ✅ Request Interceptor: Xử lý trước khi gửi request
axiosInstance.interceptors.request.use(
  (config) => {
    // Nếu gửi dữ liệu dạng FormData (như upload file, hình ảnh)
    // thì để Axios tự động thiết lập Content-Type cùng với boundary
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
      // Vô hiệu hóa hoặc kéo dài timeout khi upload file lớn
      if (config.timeout === 10000 || !config.timeout) {
        config.timeout = 0;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// ✅ Response Interceptor: Xử lý sau khi nhận phản hồi từ Server
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined" && !isRedirectingToLogin) {
        const currentPath = window.location.pathname;
        const isPublicRoute =
          ["/auth/login", "/auth/forgot-password"].some((route) =>
            currentPath.startsWith(route),
          ) || currentPath === "/";

        if (!isPublicRoute) {
          isRedirectingToLogin = true;
          toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
          setTimeout(() => {
            const redirect = window.location.pathname + window.location.search;
            window.location.href = `/auth/login?redirect=${encodeURIComponent(redirect)}`;
          }, 1500);
        }
      }
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
