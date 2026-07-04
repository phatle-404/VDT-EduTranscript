"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Role, getRoleLabel } from "@/enums/role";
import { Gender, getGenderLabel } from "@/enums/gender";
import { adminUserService } from "@/services/admin-user";
import { adminSubjectService } from "@/services/admin-subject";
import { adminClassService } from "@/services/admin-class";
import type { AdminUser, AdminSubject, AdminClass } from "@/types/admin";
import { toast } from "sonner";

interface AccountFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: AdminUser | null;
  onSuccess: () => void;
}

const GRADE_OPTIONS = ["GRADE_10", "GRADE_11", "GRADE_12"];
const GRADE_LABELS: Record<string, string> = {
  GRADE_10: "Khối 10",
  GRADE_11: "Khối 11",
  GRADE_12: "Khối 12",
};

export function AccountFormDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: AccountFormDialogProps) {
  const isEdit = !!user;

  const [username, setUsername] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [role, setRole] = React.useState<Role>(Role.STUDENT);
  const [isActive, setIsActive] = React.useState(true);
  const [phone, setPhone] = React.useState("");
  const [gender, setGender] = React.useState("MALE");

  const [subjects, setSubjects] = React.useState<AdminSubject[]>([]);
  const [classes, setClasses] = React.useState<AdminClass[]>([]);

  const [studentCode, setStudentCode] = React.useState("");
  const [selectedClassId, setSelectedClassId] = React.useState<number | null>(
    null,
  );
  const [selectedSubjectId, setSelectedSubjectId] = React.useState<
    number | null
  >(null);
  const [selectedGrades, setSelectedGrades] = React.useState<string[]>([]);

  const [loading, setLoading] = React.useState(false);
  const [loadingData, setLoadingData] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    Promise.resolve().then(() => {
      if (user) {
        setUsername(user.username);
        setFullName(user.full_name);
        setPassword("");
        setRole(user.role);
        setIsActive(user.is_active);
        setPhone("");
        setGender(user.gender || "MALE");
        setStudentCode("");
        setSelectedClassId(null);
        setSelectedSubjectId(null);
        setSelectedGrades([]);
        if (
          user.role === Role.STUDENT &&
          user.detail_info &&
          "student_code" in user.detail_info
        ) {
          setStudentCode(user.detail_info.student_code || "");
        }
      } else {
        setUsername("");
        setFullName("");
        setPassword("");
        setRole(Role.STUDENT);
        setIsActive(true);
        setPhone("");
        setGender("MALE");
        setStudentCode("");
        setSelectedClassId(null);
        setSelectedSubjectId(null);
        setSelectedGrades([]);
      }
    });
  }, [open, user]);

  React.useEffect(() => {
    if (!open) return;
    Promise.resolve().then(() => setLoadingData(true));
    Promise.all([
      adminSubjectService.getSubjects(),
      adminClassService.getClasses(),
    ])
      .then(([sub, c]) => {
        setSubjects(sub.data);
        setClasses(c.data);
      })
      .catch(() => {
        toast.error("Không thể tải dữ liệu.");
      })
      .finally(() => setLoadingData(false));
  }, [open]);

  const handleGradeToggle = (grade: string) => {
    setSelectedGrades((prev) =>
      prev.includes(grade) ? prev.filter((g) => g !== grade) : [...prev, grade],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isEdit && user) {
        await adminUserService.updateUser(user.id, {
          full_name: fullName,
          ...(password ? { password } : {}),
          is_active: isActive,
          gender: gender || undefined,
        });
        toast.success("Cập nhật tài khoản thành công!");
      } else {
        await adminUserService.createUser({
          username,
          full_name: fullName,
          password,
          role,
          phone: phone || undefined,
          gender: gender || undefined,
          ...(role === Role.STUDENT
            ? {
                student_code: studentCode || undefined,
                class_id: selectedClassId || undefined,
              }
            : {}),
          ...(role === Role.TEACHER
            ? {
                subject_id: selectedSubjectId || undefined,
                grade_levels: selectedGrades,
              }
            : {}),
        });
        toast.success("Tạo tài khoản thành công!");
      }
      onSuccess();
      onOpenChange(false);
    } catch {
      toast.error(isEdit ? "Cập nhật thất bại." : "Tạo tài khoản thất bại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Chỉnh sửa tài khoản" : "Thêm tài khoản mới"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Cập nhật thông tin tài khoản người dùng."
              : "Tạo tài khoản mới và phân quyền cho người dùng."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="username">Tên đăng nhập</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isEdit}
                placeholder="Ít nhất 4 ký tự"
                required
                minLength={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">
                Mật khẩu {isEdit && "(để trống nếu không đổi)"}
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required={!isEdit}
                placeholder={
                  isEdit ? "Để trống nếu không đổi" : "Nhập mật khẩu"
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Họ và tên</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="Nhập họ và tên đầy đủ"
              />
            </div>
            <div className="space-y-2">
              <Label>Vai trò</Label>
              <Select
                value={role}
                onValueChange={(v) => setRole(v as Role)}
                disabled={isEdit}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{getRoleLabel(role)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Object.values(Role).map((r) => (
                    <SelectItem key={r} value={r}>
                      {getRoleLabel(r)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Số điện thoại</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={isEdit ? "Nhập số điện thoại" : "Nhập số điện thoại"}
                disabled={isEdit}
              />
            </div>
            <div className="space-y-2">
              <Label>Giới tính</Label>
              <Select
                value={gender}
                onValueChange={(v) => setGender(v ?? "MALE")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{gender ? getGenderLabel(gender as Gender) : "Chọn giới tính..."}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Object.values(Gender).map((g) => (
                    <SelectItem key={g} value={g}>
                      {getGenderLabel(g)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {isEdit && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="isActive"
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(checked === true)}
              />
              <Label htmlFor="isActive" className="text-sm font-normal">
                Kích hoạt tài khoản
              </Label>
            </div>
          )}

          {!isEdit && role === Role.STUDENT && (
            <div className="space-y-3 rounded-md border p-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Thông tin học sinh
              </p>
              {loadingData ? (
                <p className="text-sm text-muted-foreground">Đang tải...</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="studentCode">Mã học sinh</Label>
                    <Input
                      id="studentCode"
                      value={studentCode}
                      onChange={(e) => setStudentCode(e.target.value)}
                      placeholder="VD: HS001 (để trống để tự động sinh)"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Lớp</Label>
                    <Select
                      value={selectedClassId?.toString() || ""}
                      onValueChange={(v) => setSelectedClassId(Number(v))}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Chọn lớp..." />
                      </SelectTrigger>
                      <SelectContent>
                        {classes.map((c) => (
                          <SelectItem key={c.id} value={c.id.toString()}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </div>
          )}

          {!isEdit && role === Role.TEACHER && (
            <div className="space-y-3 rounded-md border p-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Thông tin giáo viên
              </p>
              {loadingData ? (
                <p className="text-sm text-muted-foreground">Đang tải...</p>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Mã giáo viên</Label>
                      <Input
                        value="(Tự động sinh theo năm)"
                        disabled
                        className="text-muted-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Môn dạy</Label>
                    <Select
                      value={selectedSubjectId?.toString() || ""}
                      onValueChange={(v) => setSelectedSubjectId(Number(v))}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Chọn môn..." />
                      </SelectTrigger>
                        <SelectContent>
                          {subjects.map((s) => (
                            <SelectItem key={s.id} value={s.id.toString()}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Khối giảng dạy</Label>
                    <div className="flex gap-4">
                      {GRADE_OPTIONS.map((grade) => (
                        <div key={grade} className="flex items-center gap-1.5">
                          <Checkbox
                            id={`grade-${grade}`}
                            checked={selectedGrades.includes(grade)}
                            onCheckedChange={() => handleGradeToggle(grade)}
                          />
                          <Label
                            htmlFor={`grade-${grade}`}
                            className="text-sm font-normal"
                          >
                            {GRADE_LABELS[grade] || grade}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={loading} className="active:scale-[0.98] transition-all">
              {loading ? "Đang lưu..." : isEdit ? "Cập nhật" : "Tạo mới"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
