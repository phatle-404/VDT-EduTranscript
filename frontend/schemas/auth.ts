import { z } from "zod";

// Schema đăng nhập
export const loginSchema = z.object({
  username: z
    .string()
    .min(1, "Tên đăng nhập là bắt buộc")
    .min(3, "Tên đăng nhập tối thiểu 3 ký tự"),
  password: z
    .string()
    .min(1, "Mật khẩu là bắt buộc")
    .min(6, "Mật khẩu tối thiểu 6 ký tự"),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// Schema quên mật khẩu / đổi mật khẩu
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .min(1, "Email là bắt buộc")
    .email("Email không đúng định dạng"),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
