"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupButton,
} from "@/components/ui/input-group";
import { loginSchema } from "@/schemas/auth";
import { authService } from "@/services/auth";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  Info,
  Loader2,
  CheckCircle2,
} from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams
    ? searchParams.get("redirect") || "/teacher"
    : "/teacher";
  const { refetch } = useAuth();

  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(false);

  const [showPassword, setShowPassword] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errors, setErrors] = React.useState<{
    username?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(
    null,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerError(null);
    setSuccessMessage(null);

    // Validate client-side with Zod
    const validation = loginSchema.safeParse({ username, password });
    if (!validation.success) {
      const fieldErrors: { username?: string; password?: string } = {};
      validation.error.issues.forEach((issue) => {
        const path = issue.path[0] as "username" | "password";
        if (path) {
          fieldErrors[path] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);

    try {
      const data = await authService.login({
        username,
        password,
      });

      await refetch();
      toast.success("Đăng nhập thành công!");

      const backendRole = data.user?.role?.toUpperCase();

      setTimeout(() => {
        if (redirectPath && redirectPath !== "/teacher") {
          router.push(redirectPath);
        } else {
          if (backendRole === "ADMIN") {
            router.push("/admin");
          } else if (backendRole === "TEACHER") {
            router.push("/teacher");
          } else if (backendRole === "STUDENT") {
            router.push("/student");
          } else {
            router.push("/teacher");
          }
        }
      }, 800);
    } catch (error) {
      console.error("Lỗi đăng nhập:", error);

      let errorMessage = "Tên đăng nhập hoặc mật khẩu không chính xác.";

      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response &&
        error.response.data &&
        typeof error.response.data === "object" &&
        "message" in error.response.data &&
        typeof error.response.data.message === "string"
      ) {
        errorMessage = error.response.data.message;
      }

      toast.error(errorMessage);
      setServerError(errorMessage);
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-linear-to-br from-background to-accent/20 min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      {/* Hộp chữ nhật Đăng nhập (Card) */}
      <div className="w-full max-w-sm md:max-w-5xl bg-card border border-border rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col md:flex-row min-h-[500px] animate-in fade-in slide-in-from-bottom-2 duration-300">
        {/* Cột Trái: Visual Template (Chỉ hiện trên desktop) */}
        <div className="hidden md:flex md:w-[40%] bg-secondary/50 border-r border-border select-none items-center justify-center">
          <Image
            className="w-full h-auto max-h-full object-contain rounded-lg shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)] transition-all duration-700 hover:scale-105"
            src="/LoginTemplate.webp"
            alt="EduTranscript Login Visual"
            width={600}
            height={600}
            priority
            draggable={false}
          />
        </div>

        {/* Cột Phải: Form Đăng Nhập */}
        <div className="w-full md:w-[60%] p-5 sm:p-10 lg:p-12 flex flex-1 flex-col justify-center bg-card">
          <div className="w-full space-y-6">
            {/* Logo & Tiêu đề */}
            <div className="flex flex-col items-center text-center sm:items-start sm:text-left space-y-2.5 w-full">
              <Image
                src="/web_logo.svg"
                alt="EduTranscript Logo"
                width={160}
                height={42}
                className="h-8 w-auto dark:invert"
                priority
              />
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-tight">
                Hệ thống Quản lý Học bạ & Sổ điểm Điện tử
              </p>
              <h2 className="text-xl font-bold tracking-tight text-foreground mt-1">
                Đăng nhập hệ thống
              </h2>
            </div>

            {/* Form thực tế */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Phản hồi lỗi hệ thống */}
              {serverError && (
                <div className="rounded-[4px] bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive flex items-start gap-2 animate-in fade-in slide-in-from-top-1">
                  <Info className="size-4 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              {/* Thông báo thành công */}
              {successMessage && (
                <div className="rounded-[4px] bg-primary/10 border border-primary/20 p-3 text-xs text-primary flex items-start gap-2 animate-in fade-in slide-in-from-top-1">
                  <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Input Tài khoản */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <Label htmlFor="username">Tên đăng nhập</Label>
                  {errors.username && (
                    <span className="text-[10px] font-medium text-destructive">
                      {errors.username}
                    </span>
                  )}
                </div>
                <InputGroup
                  className={`h-11 ${errors.username ? "aria-invalid:border-destructive ring-destructive/20 border-destructive" : ""}`}
                >
                  <InputGroupAddon align="inline-start">
                    <User className="size-4" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="username"
                    type="text"
                    autoComplete="username"
                    placeholder="Nhập tên đăng nhập (VD: teacher01)"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (errors.username)
                        setErrors((prev) => ({ ...prev, username: undefined }));
                    }}
                    disabled={isLoading}
                    required
                  />
                </InputGroup>
              </div>

              {/* Input Mật khẩu */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <Label htmlFor="password">Mật khẩu</Label>
                  {errors.password && (
                    <span className="text-[10px] font-medium text-destructive">
                      {errors.password}
                    </span>
                  )}
                </div>
                <InputGroup
                  className={`h-11 ${errors.password ? "aria-invalid:border-destructive ring-destructive/20 border-destructive" : ""}`}
                >
                  <InputGroupAddon align="inline-start">
                    <Lock className="size-4" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password)
                        setErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    disabled={isLoading}
                    required
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"
                      }
                      disabled={isLoading}
                      size="icon-sm"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
              </div>

              {/* Ghi nhớ & Quên mật khẩu */}
              <div className="flex items-center justify-between pt-1 text-xs">
                <div className="flex items-center gap-2 py-1.5">
                  <Checkbox
                    id="remember-me"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(!!checked)}
                    disabled={isLoading}
                  />
                  <Label
                    htmlFor="remember-me"
                    className="text-xs font-normal text-muted-foreground cursor-pointer select-none py-1"
                  >
                    Ghi nhớ đăng nhập
                  </Label>
                </div>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-primary hover:underline py-1.5"
                >
                  Quên mật khẩu?
                </Link>
              </div>

              {/* Nút Submit Đăng nhập */}
              <Button
                type="submit"
                variant="default"
                className="w-full h-11 text-xs font-bold uppercase tracking-wider bg-primary hover:bg-primary/95 text-primary-foreground rounded-[4px] transition-all duration-200 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    ĐANG XỬ LÝ...
                  </>
                ) : (
                  "ĐĂNG NHẬP"
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
