"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from "@/components/ui/combobox";
import {
  MapPin,
  Phone,
  Save,
  Loader2,
} from "lucide-react";
import {
  profileUpdateSchema,
  type ProfileUpdateFormData,
} from "@/schemas/student-portal";
import { useStudentProfile } from "@/hooks/use-student-profile";
import { Gender, getGenderLabel } from "@/enums/gender";
import { addressService } from "@/services";
import type { Province, Ward } from "@/types";

const inputClass =
  "h-9 w-full min-w-0 rounded-sm border border-border bg-transparent px-2.5 py-1 text-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </Label>
      <div className="h-9 rounded-sm border border-border bg-input/30 px-2.5 py-1 text-xs font-medium flex items-center">
        {value || "—"}
      </div>
    </div>
  );
}

export function ProfileSection() {
  const { profile, isLoading, isError, refetch, updateProfile, isUpdating } =
    useStudentProfile();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProfileUpdateFormData>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      phone: "",
      parentName: "",
      parentContact: "",
      provinceCode: "",
      wardCode: "",
      street: "",
    },
  });

  const watchProvinceCode = watch("provinceCode");

  // Address states
  const [provinces, setProvinces] = React.useState<Province[]>([]);
  const [wards, setWards] = React.useState<Ward[]>([]);
  const [provinceSearch, setProvinceSearch] = React.useState("");
  const [wardSearch, setWardSearch] = React.useState("");
  const [openProvince, setOpenProvince] = React.useState(false);
  const [openWard, setOpenWard] = React.useState(false);

  // Load provinces list
  React.useEffect(() => {
    const fetchProvinces = async () => {
      try {
        const data = await addressService.getProvinces();
        setProvinces(data || []);
      } catch (err) {
        console.error("Lỗi tải danh sách tỉnh thành:", err);
      }
    };
    fetchProvinces();
  }, []);

  // Fetch wards when province changes
  React.useEffect(() => {
    if (!watchProvinceCode) {
      setWards([]);
      setWardSearch("");
      return;
    }

    const fetchWards = async () => {
      try {
        const data = await addressService.getWards(watchProvinceCode);
        setWards(data || []);
      } catch (err) {
        console.error("Lỗi tải danh sách phường xã:", err);
      }
    };
    fetchWards();
  }, [watchProvinceCode]);

  // Populate form when profile loads
  React.useEffect(() => {
    if (profile) {
      reset({
        phone: profile.phone ?? "",
        parentName: profile.parent_name ?? "",
        parentContact: profile.parent_phone ?? "",
        provinceCode: profile.province_code ?? "",
        wardCode: profile.ward_code ?? "",
        street: profile.address ?? "",
      });
      setProvinceSearch(profile.province ?? "");
      setWardSearch(profile.ward ?? "");
    }
  }, [profile, reset]);

  // Autocomplete filtering
  const filteredProvinces = React.useMemo(() => {
    return provinces.filter((p) =>
      p.name.toLowerCase().includes(provinceSearch.toLowerCase()),
    );
  }, [provinces, provinceSearch]);

  const filteredWards = React.useMemo(() => {
    return wards.filter((w) =>
      w.name.toLowerCase().includes(wardSearch.toLowerCase()),
    );
  }, [wards, wardSearch]);

  const handleProvinceSelect = (code: string | null) => {
    if (code === null) {
      setValue("provinceCode", "", { shouldDirty: true });
      setProvinceSearch("");
      setValue("wardCode", "", { shouldDirty: true });
      setWardSearch("");
      setWards([]);
      return;
    }
    const pName = provinces.find((p) => String(p.code) === code)?.name || "";
    setValue("provinceCode", code, { shouldDirty: true });
    setProvinceSearch(pName);
    setValue("wardCode", "", { shouldDirty: true });
    setWardSearch("");
    setWards([]);
  };

  const handleWardSelect = (code: string | null) => {
    if (code === null) {
      setValue("wardCode", "", { shouldDirty: true });
      setWardSearch("");
      return;
    }
    const wName = wards.find((w) => String(w.code) === code)?.name || "";
    setValue("wardCode", code, { shouldDirty: true });
    setWardSearch(wName);
  };

  if (isLoading) {
    return (
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-full" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-sm text-muted-foreground mb-3">
            Không thể tải thông tin hồ sơ.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Thử lại
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl border-border bg-card shadow-sm">
      <CardHeader>
        <CardTitle className="text-sm font-bold">
          Thông tin cá nhân
        </CardTitle>
        <CardDescription className="text-[11px] text-muted-foreground">
          Xem và cập nhật thông tin liên hệ của bạn.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit((data) => updateProfile(data))} className="space-y-6">
          {/* View-only fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ProfileField
              label="Mã học sinh"
              value={profile?.student_code}
            />
            <ProfileField label="Họ và tên" value={profile?.full_name} />
            <ProfileField
              label="Ngày sinh"
              value={
                profile?.date_of_birth
                  ? new Date(profile.date_of_birth).toLocaleDateString(
                      "vi-VN",
                    )
                  : null
              }
            />
            <ProfileField
              label="Giới tính"
              value={getGenderLabel(profile?.gender as Gender)}
            />
            <ProfileField label="Lớp" value={profile?.class?.name} />
            <ProfileField
              label="Niên khóa"
              value={profile?.academic_year?.name}
            />
          </div>

          <Separator />

          {/* Editable: Phone & Parent info */}
          <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Phone className="h-4.5 w-4.5 text-primary" />
              <h3 className="text-sm font-bold text-foreground">
                Thông tin liên hệ
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <Label
                  htmlFor="phone"
                  className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Số điện thoại
                </Label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="Nhập số điện thoại"
                  className={inputClass}
                  {...register("phone")}
                  aria-invalid={!!errors.phone}
                />
                {errors.phone && (
                  <p className="text-[10px] text-destructive font-semibold">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="parentName"
                  className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Họ và tên phụ huynh
                </Label>
                <input
                  id="parentName"
                  type="text"
                  placeholder="Nhập họ tên phụ huynh"
                  className={inputClass}
                  {...register("parentName")}
                  aria-invalid={!!errors.parentName}
                />
                {errors.parentName && (
                  <p className="text-[10px] text-destructive font-semibold">
                    {errors.parentName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label
                  htmlFor="parentContact"
                  className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  SĐT phụ huynh
                </Label>
                <input
                  id="parentContact"
                  type="tel"
                  placeholder="Nhập SĐT phụ huynh"
                  className={inputClass}
                  {...register("parentContact")}
                  aria-invalid={!!errors.parentContact}
                />
                {errors.parentContact && (
                  <p className="text-[10px] text-destructive font-semibold">
                    {errors.parentContact.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Editable: Address */}
          <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <MapPin className="h-4.5 w-4.5 text-primary" />
              <h3 className="text-sm font-bold text-foreground">
                Địa chỉ thường trú
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                  Tỉnh / Thành phố
                </Label>
                <Combobox
                  value={watchProvinceCode || ""}
                  onValueChange={handleProvinceSelect}
                  open={openProvince}
                  onOpenChange={setOpenProvince}
                >
                  <ComboboxInput
                    placeholder="Gõ để tìm kiếm..."
                    value={provinceSearch}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setProvinceSearch(e.target.value)
                    }
                    showTrigger
                    showClear={!!watchProvinceCode}
                    className="h-9 w-full rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium"
                  />
                  <ComboboxContent className="w-56 max-h-60 overflow-y-auto bg-popover border border-border p-1 shadow-md rounded-sm z-50">
                    <ComboboxList>
                      {filteredProvinces.map((p) => (
                        <ComboboxItem
                          key={p.code}
                          value={String(p.code)}
                          className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm"
                        >
                          {p.name}
                        </ComboboxItem>
                      ))}
                      {filteredProvinces.length === 0 && (
                        <ComboboxEmpty className="p-2 text-center text-xs text-muted-foreground">
                          Không tìm thấy tỉnh thành
                        </ComboboxEmpty>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                  Phường / Xã
                </Label>
                <Combobox
                  value={watch("wardCode") || ""}
                  onValueChange={handleWardSelect}
                  open={openWard}
                  onOpenChange={setOpenWard}
                  disabled={!watchProvinceCode}
                >
                  <ComboboxInput
                    placeholder="Gõ để tìm kiếm..."
                    value={wardSearch}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setWardSearch(e.target.value)
                    }
                    showTrigger
                    showClear={!!watch("wardCode")}
                    className="h-9 w-full rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium"
                  />
                  <ComboboxContent className="w-56 max-h-60 overflow-y-auto bg-popover border border-border p-1 shadow-md rounded-sm z-50">
                    <ComboboxList>
                      {filteredWards.map((w) => (
                        <ComboboxItem
                          key={w.code}
                          value={String(w.code)}
                          className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm"
                        >
                          {w.name}
                        </ComboboxItem>
                      ))}
                      {filteredWards.length === 0 && (
                        <ComboboxEmpty className="p-2 text-center text-xs text-muted-foreground">
                          Không tìm thấy phường xã
                        </ComboboxEmpty>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label
                  htmlFor="street"
                  className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Địa chỉ chi tiết (Số nhà, đường...)
                </Label>
                <input
                  id="street"
                  type="text"
                  placeholder="Ví dụ: Số 123, đường Nguyễn Trãi"
                  className={inputClass}
                  {...register("street")}
                  aria-invalid={!!errors.street}
                />
                {errors.street && (
                  <p className="text-[10px] text-destructive font-semibold">
                    {errors.street.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Save button */}
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isUpdating || !isDirty}
              className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer h-9 px-4 flex items-center gap-1.5"
            >
              {isUpdating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
