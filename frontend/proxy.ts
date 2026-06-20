import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Hàm giải mã JWT payload mà không cần verify chữ ký (phù hợp chạy trong Edge Runtime của Proxy)
function parseJwt(token: string) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  const { pathname } = request.nextUrl;

  // 1. Xác định các route thuộc về từng Role
  const isAdminRoute = pathname.startsWith("/admin");
  const isTeacherRoute = pathname.startsWith("/teacher");
  const isStudentRoute = pathname.startsWith("/student");
  const isProtectedRoute = isAdminRoute || isTeacherRoute || isStudentRoute;

  const isAuthRoute = pathname.startsWith("/auth");

  // 2. Nếu chưa đăng nhập mà truy cập route được bảo vệ
  if (!token && isProtectedRoute) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("redirect", pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Nếu đã đăng nhập
  if (token) {
    const payload = parseJwt(token);
    const role = payload?.role?.toUpperCase();

    // Nếu đang ở trang auth/login hoặc landing page, chuyển hướng về trang dashboard đúng vai trò
    if (isAuthRoute || pathname === "/") {
      if (role === "ADMIN") {
        return NextResponse.redirect(new URL("/admin", request.url));
      } else if (role === "TEACHER") {
        return NextResponse.redirect(new URL("/teacher", request.url));
      } else if (role === "STUDENT") {
        return NextResponse.redirect(new URL("/student", request.url));
      }
    }

    // Bảo vệ chéo: Kiểm tra xem user có truy cập đúng route vai trò của mình không
    if (isAdminRoute && role !== "ADMIN") {
      return redirectToCorrectDashboard(role, request);
    }
    if (isTeacherRoute && role !== "TEACHER") {
      return redirectToCorrectDashboard(role, request);
    }
    if (isStudentRoute && role !== "STUDENT") {
      return redirectToCorrectDashboard(role, request);
    }
  }

  return NextResponse.next();
}

function redirectToCorrectDashboard(role: string | undefined, request: NextRequest) {
  if (role === "ADMIN") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  if (role === "TEACHER") {
    return NextResponse.redirect(new URL("/teacher", request.url));
  }
  if (role === "STUDENT") {
    return NextResponse.redirect(new URL("/student", request.url));
  }
  
  // Mặc định nếu role không hợp lệ hoặc không xác định thì xoá cookie và redirect về login
  const response = NextResponse.redirect(new URL("/auth/login", request.url));
  response.cookies.delete("access_token");
  return response;
}

// Chỉ áp dụng proxy cho các đường dẫn này
export const config = {
  matcher: [
    "/admin/:path*",
    "/teacher/:path*",
    "/student/:path*",
    "/auth/:path*",
    "/",
  ],
};
