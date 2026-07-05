"use client";

import * as React from "react";
import { userService } from "@/services/user";
import { authService } from "@/services/auth";
import { UserProfileResponse } from "@/types/user";
import { toast } from "sonner";

interface AuthContextType {
  user: UserProfileResponse | null;
  isLoading: boolean;
  refetch: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<UserProfileResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  const fetchProfile = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await userService.getCurrentUser();
      setUser(data);
    } catch (error) {
      console.warn("Chưa đăng nhập hoặc token không hợp lệ:", error);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await userService.getCurrentUser();
        if (active) {
          setUser(data);
        }
      } catch (error) {
        console.warn("Chưa đăng nhập hoặc token không hợp lệ:", error);
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = React.useCallback(async () => {
    try {
      await authService.logout();
      setUser(null);
      toast.success("Đăng xuất thành công!");
      window.location.href = "/auth/login";
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
      toast.error("Lỗi đăng xuất, đang điều hướng...");
      setUser(null);
      window.location.href = "/auth/login";
    }
  }, []);

  const value = React.useMemo(
    () => ({
      user,
      isLoading,
      refetch: fetchProfile,
      logout: handleLogout,
    }),
    [user, isLoading, fetchProfile, handleLogout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider");
  }
  return context;
}
