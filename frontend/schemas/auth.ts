import { z } from "zod";

// Schema đăng nhập - Phù hợp cho cả Giáo viên, Học sinh, Phụ huynh, Admin
export const loginSchema = z.object({
  username: z
    .string()
    .min(1, "Tên tài khoản hoặc mã số là bắt buộc")
    .min(3, "Tên tài khoản tối thiểu 3 ký tự"),
  password: z
    .string()
    .min(1, "Mật khẩu là bắt buộc")
    .min(6, "Mật khẩu tối thiểu 6 ký tự"),
  role: z.enum(["admin", "teacher", "student", "parent"], {
    message: "Vui lòng chọn vai trò hợp lệ",
  }),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// Schema quên mật khẩu / đổi mật khẩu
export const forgotPasswordSchema = z.object({
  email: z.string().min(1, "Email là bắt buộc").email("Email không đúng định dạng"),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
