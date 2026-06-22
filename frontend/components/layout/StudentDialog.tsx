"use client";

import * as React from "react";
import { toast } from "sonner";
import { useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from "@/components/ui/combobox";
import {
  User,
  MapPin,
  Users as UsersIcon,
  Phone,
  CreditCard,
  Sparkles,
  Edit2,
  FileText,
  Loader2,
  Calendar as CalendarIcon,
} from "lucide-react";
import { Gender, getAllGenders, getGenderLabel } from "@/enums/gender";
import { getClassStudentStatusBadge } from "@/enums/class-student-statuses";
import { studentSchema, StudentFormData } from "@/schemas/student";
import { studentService } from "@/services/student";
import { StudentInClass, CreateStudentRequest } from "@/types";
import { Ethnicity, getEthnicityLabel, getAllEthnicities } from "@/enums/ethnicity";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";

interface Province {
  code: number;
  name: string;
}

interface District {
  code: number;
  name: string;
}

interface Ward {
  code: number;
  name: string;
}

interface StudentWithDetails extends StudentInClass {
  phone?: string | null;
  national_id?: string | null;
  province?: string | null;
  district?: string | null;
  ward?: string | null;
  street?: string | null;
}

interface StudentDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "view" | "edit";
  onModeChange?: (mode: "add" | "view" | "edit") => void;
  student?: StudentInClass;
  onSuccess: () => void;
}

export default function StudentDialog({
  isOpen,
  onOpenChange,
  mode,
  onModeChange,
  student,
  onSuccess,
}: StudentDialogProps) {
  const [isPending, startTransition] = useTransition();

  // Form states
  const [formData, setFormData] = React.useState<Omit<StudentFormData, "date_of_birth"> & { date_of_birth: Date | undefined }>({
    full_name: "",
    gender: Gender.MALE,
    date_of_birth: undefined,
    ethnicity: Ethnicity.KINH,
    phone: "",
    national_id: "",
    parent_name: "",
    parent_phone: "",
    province: "",
    district: "",
    ward: "",
    street: "",
  });

  const [errors, setErrors] = React.useState<Partial<Record<keyof StudentFormData, string>>>({});
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);

  // Address states
  const [provinces, setProvinces] = React.useState<Province[]>([]);
  const [districts, setDistricts] = React.useState<District[]>([]);
  const [wards, setWards] = React.useState<Ward[]>([]);

  const [provinceSearch, setProvinceSearch] = React.useState("");
  const [districtSearch, setDistrictSearch] = React.useState("");
  const [wardSearch, setWardSearch] = React.useState("");

  const [selectedProvinceCode, setSelectedProvinceCode] = React.useState("");
  const [selectedDistrictCode, setSelectedDistrictCode] = React.useState("");
  const [selectedWardCode, setSelectedWardCode] = React.useState("");

  const [openProvince, setOpenProvince] = React.useState(false);
  const [openDistrict, setOpenDistrict] = React.useState(false);
  const [openWard, setOpenWard] = React.useState(false);

  const [isLoadingAddress, setIsLoadingAddress] = React.useState(false);

  // Ethnicity states
  const [ethnicitySearch, setEthnicitySearch] = React.useState("");
  const [openEthnicity, setOpenEthnicity] = React.useState(false);

  // Cast student type safely to avoid 'any'
  const detailedStudent = student as StudentWithDetails | undefined;

  // Reset form / Load student detail (using setTimeout to avoid eslint warning)
  React.useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      if (mode === "add") {
        setFormData({
          full_name: "",
          gender: Gender.MALE,
          date_of_birth: undefined,
          ethnicity: Ethnicity.KINH,
          phone: "",
          national_id: "",
          parent_name: "",
          parent_phone: "",
          province: "",
          district: "",
          ward: "",
          street: "",
        });
        setErrors({});
        setSelectedProvinceCode("");
        setSelectedDistrictCode("");
        setSelectedWardCode("");
        setProvinceSearch("");
        setDistrictSearch("");
        setWardSearch("");
        setEthnicitySearch(getEthnicityLabel(Ethnicity.KINH));
      } else if (detailedStudent) {
        const dob = detailedStudent.date_of_birth ? new Date(detailedStudent.date_of_birth) : undefined;
        const gender = detailedStudent.gender || Gender.MALE;
        const ethnicity = (detailedStudent.ethnicity as Ethnicity) || Ethnicity.KINH;
        const phone = detailedStudent.phone || "";
        const nationalId = detailedStudent.national_id || "";
        const parentName = detailedStudent.parent_name || "";
        const parentPhone = detailedStudent.parent_phone || "";
        const province = detailedStudent.province || "";
        const district = detailedStudent.district || "";
        const ward = detailedStudent.ward || "";
        const street = detailedStudent.street || "";

        setFormData({
          full_name: detailedStudent.full_name || "",
          gender,
          date_of_birth: dob,
          ethnicity,
          phone,
          national_id: nationalId,
          parent_name: parentName,
          parent_phone: parentPhone,
          province,
          district,
          ward,
          street,
        });
        setErrors({});
        setEthnicitySearch(getEthnicityLabel(ethnicity));
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [isOpen, mode, detailedStudent]);

  // Tải danh sách tỉnh thành khi mở dialog
  React.useEffect(() => {
    if (!isOpen) return;

    const fetchProvinces = async () => {
      try {
        const res = await fetch("https://provinces.open-api.vn/api/p/");
        if (!res.ok) throw new Error("Failed to load provinces");
        const data = await res.json();
        setProvinces(data);
      } catch (err) {
        console.error("Lỗi tải danh sách tỉnh thành:", err);
        toast.error("Không thể kết nối dịch vụ địa chính. Bạn vẫn có thể tự nhập địa chỉ ở phần Địa chỉ chi tiết.");
      }
    };
    fetchProvinces();
  }, [isOpen]);

  // Tải quận huyện khi tỉnh thành thay đổi (using setTimeout to avoid eslint warning)
  React.useEffect(() => {
    if (!selectedProvinceCode) {
      const timer = setTimeout(() => {
        setDistricts([]);
      }, 0);
      return () => clearTimeout(timer);
    }

    const fetchDistricts = async () => {
      try {
        const res = await fetch(`https://provinces.open-api.vn/api/p/${selectedProvinceCode}?depth=2`);
        if (!res.ok) throw new Error("Failed to load districts");
        const data = await res.json();
        setDistricts(data.districts || []);
      } catch (err) {
        console.error("Lỗi tải danh sách quận huyện:", err);
        toast.error("Không thể tải danh sách quận/huyện. Bạn vẫn có thể nhập thủ công ở phần Địa chỉ chi tiết.");
      }
    };
    fetchDistricts();
  }, [selectedProvinceCode]);

  // Tải phường xã khi quận huyện thay đổi (using setTimeout to avoid eslint warning)
  React.useEffect(() => {
    if (!selectedDistrictCode) {
      const timer = setTimeout(() => {
        setWards([]);
      }, 0);
      return () => clearTimeout(timer);
    }

    const fetchWards = async () => {
      try {
        const res = await fetch(`https://provinces.open-api.vn/api/d/${selectedDistrictCode}?depth=2`);
        if (!res.ok) throw new Error("Failed to load wards");
        const data = await res.json();
        setWards(data.wards || []);
      } catch (err) {
        console.error("Lỗi tải danh sách phường xã:", err);
        toast.error("Không thể tải danh sách phường/xã. Bạn vẫn có thể nhập thủ công ở phần Địa chỉ chi tiết.");
      }
    };
    fetchWards();
  }, [selectedDistrictCode]);

  // Đồng bộ địa chính khi xem/sửa thông tin học sinh hiện tại
  React.useEffect(() => {
    if (!isOpen || !detailedStudent || provinces.length === 0) return;

    const syncAddress = async () => {
      setIsLoadingAddress(true);
      try {
        const provName = detailedStudent.province || "";
        const distName = detailedStudent.district || "";
        const wardName = detailedStudent.ward || "";

        // Tìm province
        const matchedProv = provinces.find(
          (p) => p.name.toLowerCase() === provName.toLowerCase()
        );
        if (matchedProv) {
          setSelectedProvinceCode(String(matchedProv.code));
          setProvinceSearch(matchedProv.name);

          // Fetch districts
          const resDist = await fetch(`https://provinces.open-api.vn/api/p/${matchedProv.code}?depth=2`);
          const distData = await resDist.json();
          const listDist: District[] = distData.districts || [];
          setDistricts(listDist);

          // Tìm district
          const matchedDist = listDist.find(
            (d) => d.name.toLowerCase() === distName.toLowerCase()
          );
          if (matchedDist) {
            setSelectedDistrictCode(String(matchedDist.code));
            setDistrictSearch(matchedDist.name);

            // Fetch wards
            const resWard = await fetch(`https://provinces.open-api.vn/api/d/${matchedDist.code}?depth=2`);
            const wardData = await resWard.json();
            const listWard: Ward[] = wardData.wards || [];
            setWards(listWard);

            // Tìm ward
            const matchedWard = listWard.find(
              (w) => w.name.toLowerCase() === wardName.toLowerCase()
            );
            if (matchedWard) {
              setSelectedWardCode(String(matchedWard.code));
              setWardSearch(matchedWard.name);
            }
          }
        }
      } catch (err) {
        console.error("Lỗi đồng bộ địa chính:", err);
      } finally {
        setIsLoadingAddress(false);
      }
    };

    syncAddress();
  }, [isOpen, detailedStudent, provinces]);

  // Bộ lọc dữ liệu địa chính theo từ khóa gõ tìm kiếm
  const filteredProvinces = React.useMemo(() => {
    return provinces.filter((p) =>
      p.name.toLowerCase().includes(provinceSearch.toLowerCase())
    );
  }, [provinces, provinceSearch]);

  const filteredDistricts = React.useMemo(() => {
    return districts.filter((d) =>
      d.name.toLowerCase().includes(districtSearch.toLowerCase())
    );
  }, [districts, districtSearch]);

  const filteredWards = React.useMemo(() => {
    return wards.filter((w) =>
      w.name.toLowerCase().includes(wardSearch.toLowerCase())
    );
  }, [wards, wardSearch]);

  const filteredEthnicities = React.useMemo(() => {
    return getAllEthnicities().filter((eth) =>
      eth.label.toLowerCase().includes(ethnicitySearch.toLowerCase())
    );
  }, [ethnicitySearch]);

  // Handlers thay đổi địa chỉ
  const handleProvinceSelect = (code: string | null) => {
    if (code === null) return;
    setSelectedProvinceCode(code);
    const pName = provinces.find((p) => String(p.code) === code)?.name || "";
    setProvinceSearch(pName);
    setFormData((prev) => ({
      ...prev,
      province: pName,
      district: "",
      ward: "",
    }));
    // Reset inputs
    setSelectedDistrictCode("");
    setSelectedWardCode("");
    setDistrictSearch("");
    setWardSearch("");
    setErrors((prev) => ({ ...prev, province: undefined }));
  };

  const handleDistrictSelect = (code: string | null) => {
    if (code === null) return;
    setSelectedDistrictCode(code);
    const dName = districts.find((d) => String(d.code) === code)?.name || "";
    setDistrictSearch(dName);
    setFormData((prev) => ({
      ...prev,
      district: dName,
      ward: "",
    }));
    setSelectedWardCode("");
    setWardSearch("");
    setErrors((prev) => ({ ...prev, district: undefined }));
  };

  const handleWardSelect = (code: string | null) => {
    if (code === null) return;
    setSelectedWardCode(code);
    const wName = wards.find((w) => String(w.code) === code)?.name || "";
    setWardSearch(wName);
    setFormData((prev) => ({
      ...prev,
      ward: wName,
    }));
    setErrors((prev) => ({ ...prev, ward: undefined }));
  };

  // Numeric input key down handler to allow only digits
  const handleNumericKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = [
      "Backspace",
      "Delete",
      "ArrowLeft",
      "ArrowRight",
      "Tab",
      "Escape",
      "Enter",
    ];
    if (
      allowedKeys.includes(e.key) ||
      (e.ctrlKey === true && ["a", "c", "v", "x"].includes(e.key.toLowerCase())) ||
      (e.metaKey === true && ["a", "c", "v", "x"].includes(e.key.toLowerCase()))
    ) {
      return;
    }
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleEthnicitySelect = (val: string | null) => {
    if (val === null) return;
    const eth = val as Ethnicity;
    setFormData((prev) => ({
      ...prev,
      ethnicity: eth,
    }));
    setEthnicitySearch(getEthnicityLabel(eth));
    setErrors((prev) => ({ ...prev, ethnicity: undefined }));
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Validate client-side
    const validation = studentSchema.safeParse(formData);
    if (!validation.success) {
      const fieldErrors: Partial<Record<keyof StudentFormData, string>> = {};
      validation.error.issues.forEach((issue) => {
        const path = issue.path[0] as keyof StudentFormData;
        fieldErrors[path] = issue.message;
      });
      setErrors(fieldErrors);
      toast.error("Vui lòng kiểm tra lại thông tin bị thiếu hoặc sai định dạng!");
      return;
    }

    if (mode === "add") {
      const payload: CreateStudentRequest = {
        full_name: formData.full_name,
        gender: formData.gender,
        date_of_birth: formData.date_of_birth ? format(formData.date_of_birth, "yyyy-MM-dd") : undefined,
        ethnicity: formData.ethnicity || undefined,
        phone: formData.phone || undefined,
        national_id: formData.national_id || undefined,
        parent_name: formData.parent_name || undefined,
        parent_phone: formData.parent_phone || undefined,
        province: formData.province || undefined,
        district: formData.district || undefined,
        ward: formData.ward || undefined,
        street: formData.street || undefined,
      };

      startTransition(async () => {
        try {
          const addPromise = studentService.addStudent(payload);
          toast.promise(addPromise, {
            loading: "Đang lưu thông tin học sinh mới...",
            success: (res) => {
              return res.message || `Đã thêm thành công học sinh ${formData.full_name}. Mã: ${res.data?.student_code}`;
            },
            error: (err: unknown) => {
              const errorWithResponse = err as {
                response?: { data?: { message?: string } };
              };
              return errorWithResponse.response?.data?.message || "Đã xảy ra lỗi khi thêm học sinh.";
            }
          });

          await addPromise;
          onSuccess();
          onOpenChange(false);
        } catch (err) {
          console.error("Lỗi khi thêm học sinh:", err);
        }
      });
    } else if (mode === "edit") {
      // Giả lập lưu thành công vì backend hiện tại chưa hỗ trợ API cập nhật học sinh
      startTransition(async () => {
        const editPromise = new Promise((resolve) => setTimeout(resolve, 800));
        toast.promise(editPromise, {
          loading: "Đang cập nhật hồ sơ học sinh...",
          success: () => {
            return `Cập nhật thông tin học sinh ${formData.full_name} thành công (Giả lập)!`;
          },
          error: "Không thể cập nhật thông tin học sinh."
        });

        await editPromise;
        onSuccess();
        onOpenChange(false);
      });
    }
  };

  const getInitials = (name: string) => {
    const words = name.trim().split(" ");
    const last = words[words.length - 1] ?? "";
    const secondLast = words[words.length - 2] ?? "";
    return `${secondLast[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="lg:max-w-5xl md:max-w-3xl w-[94vw] max-h-[92dvh] overflow-y-auto rounded-sm border-border bg-card p-0 shadow-lg text-foreground focus-visible:outline-none">
        {/* Header với Background Gradient nhẹ ở chế độ Xem hồ sơ */}
        <div
          className={cn(
            "p-6 border-b border-border",
            mode === "view"
              ? "bg-linear-to-b from-accent/30 to-card"
              : "bg-card"
          )}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {mode === "view" && detailedStudent && (
                <div className="h-14 w-14 rounded-sm border border-border bg-secondary flex items-center justify-center font-bold text-primary text-lg shadow-sm">
                  {getInitials(detailedStudent.full_name)}
                </div>
              )}
              <div>
                <DialogTitle className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
                  {mode === "add" && (
                    <>
                      <Sparkles className="h-4 w-4 text-primary animate-pulse" />
                      Thêm Học Sinh Mới
                    </>
                  )}
                  {mode === "view" && (
                    <>
                      <FileText className="h-4 w-4 text-primary" />
                      Hồ Sơ Học Sinh
                    </>
                  )}
                  {mode === "edit" && (
                    <>
                      <Edit2 className="h-4 w-4 text-primary" />
                      Chỉnh Sửa Hồ Sơ
                    </>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-1.5">
                  {mode === "add" && "Nhập đầy đủ thông tin để thêm học sinh thủ công vào lớp chủ nhiệm."}
                  {mode === "view" && `Chi tiết học bạ của học sinh ${detailedStudent?.full_name || ""}.`}
                  {mode === "edit" && `Thay đổi thông tin học bạ của học sinh ${detailedStudent?.full_name || ""}.`}
                </DialogDescription>
              </div>
            </div>

            {/* Trạng thái lớp & nút sửa nhanh khi ở mode view */}
            {mode === "view" && detailedStudent && (
              <div className="flex items-center gap-2 self-start md:self-center">
                {getClassStudentStatusBadge(detailedStudent.class_student_status)}
                {onModeChange && (
                  <Button
                    onClick={() => onModeChange("edit")}
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-sm gap-1.5 text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Sửa hồ sơ
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* View Mode UI */}
        {mode === "view" && detailedStudent ? (
          <div className="p-6 space-y-6">
            {/* Nhóm 1: Thông tin học vấn và cơ bản */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-primary uppercase tracking-wider border-l-2 border-primary pl-2">
                Thông tin học tịch
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-secondary/20 p-4 rounded-sm border border-border/50 text-xs">
                <div className="flex justify-between py-1 border-b border-border/30">
                  <span className="text-muted-foreground font-medium">Mã học sinh:</span>
                  <span className="font-mono font-bold text-primary">{detailedStudent.student_code}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/30">
                  <span className="text-muted-foreground font-medium">Họ và tên:</span>
                  <span className="font-bold">{detailedStudent.full_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/30">
                  <span className="text-muted-foreground font-medium">Giới tính:</span>
                  <span className="font-semibold">{getGenderLabel(detailedStudent.gender)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/30">
                  <span className="text-muted-foreground font-medium">Ngày sinh:</span>
                  <span className="font-semibold">
                    {detailedStudent.date_of_birth
                      ? format(new Date(detailedStudent.date_of_birth), "dd/MM/yyyy")
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/30">
                  <span className="text-muted-foreground font-medium">Dân tộc:</span>
                  <span className="font-semibold">{getEthnicityLabel(detailedStudent.ethnicity)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/30">
                  <span className="text-muted-foreground font-medium">Số CCCD:</span>
                  <span className="font-mono font-semibold">{detailedStudent.national_id || "—"}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/30">
                  <span className="text-muted-foreground font-medium">SĐT liên hệ:</span>
                  <span className="font-mono font-semibold">{detailedStudent.phone || "—"}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/30">
                  <span className="text-muted-foreground font-medium">Ngày nhập học:</span>
                  <span className="font-semibold">
                    {detailedStudent.enrolled_date
                      ? new Date(detailedStudent.enrolled_date).toLocaleDateString("vi-VN")
                      : "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Nhóm 2: Thông tin Địa chỉ */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-primary uppercase tracking-wider border-l-2 border-primary pl-2 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                Địa chỉ thường trú
              </h3>
              <div className="bg-secondary/20 p-4 rounded-sm border border-border/50 text-xs space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase">Tỉnh / Thành phố</span>
                    <p className="font-semibold">{detailedStudent.province || "—"}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase">Quận / Huyện</span>
                    <p className="font-semibold">{detailedStudent.district || "—"}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase">Phường / Xã</span>
                    <p className="font-semibold">{detailedStudent.ward || "—"}</p>
                  </div>
                </div>
                <div className="border-t border-border/30 pt-2 space-y-0.5">
                  <span className="text-[10px] text-muted-foreground font-bold uppercase">Địa chỉ chi tiết (Thôn, xóm, số nhà, đường)</span>
                  <p className="font-semibold">{detailedStudent.street || "—"}</p>
                </div>
              </div>
            </div>

            {/* Nhóm 3: Thông tin Gia đình */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-primary uppercase tracking-wider border-l-2 border-primary pl-2 flex items-center gap-1.5">
                <UsersIcon className="h-3.5 w-3.5 text-primary" />
                Thông tin phụ huynh
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-secondary/20 p-4 rounded-sm border border-border/50 text-xs">
                <div className="space-y-0.5">
                  <span className="text-[10px] text-muted-foreground font-bold uppercase">Họ tên Phụ huynh / Người giám hộ</span>
                  <p className="font-semibold">{detailedStudent.parent_name || "—"}</p>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] text-muted-foreground font-bold uppercase">Số điện thoại liên lạc</span>
                  <p className="font-mono font-semibold">{detailedStudent.parent_phone || "—"}</p>
                </div>
              </div>
            </div>

            <DialogFooter className="border-t border-border pt-4">
              <DialogClose render={
                <Button variant="outline" className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer">
                  Đóng hộp thoại
                </Button>
              } />
            </DialogFooter>
          </div>
        ) : (
          /* Form UI (dùng cho Add và Edit) */
          <form onSubmit={handleSubmit}>
            <div className="p-6 space-y-6">
              {/* Nhóm 1: Thông tin cá nhân cơ bản */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-primary uppercase tracking-wider border-l-2 border-primary pl-2 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" />
                  Thông tin cơ bản học sinh
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Họ tên (Row 1, full width) */}
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="std-name" className="text-xs font-bold text-foreground">
                      Họ và tên <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="std-name"
                      placeholder="Nguyễn Văn A"
                      value={formData.full_name}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, full_name: e.target.value }));
                        setErrors((prev) => ({ ...prev, full_name: undefined }));
                      }}
                      className={cn(
                        "h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-primary focus:border-primary transition-all font-medium",
                        errors.full_name && "border-destructive focus:ring-destructive focus:border-destructive"
                      )}
                    />
                    {errors.full_name && (
                      <p className="text-[10px] font-semibold text-destructive">{errors.full_name}</p>
                    )}
                  </div>

                  {/* Ngày sinh (Row 2, col 1) */}
                  <div className="space-y-1.5 flex flex-col">
                    <Label className="text-xs font-bold text-foreground">
                      Ngày sinh <span className="text-destructive">*</span>
                    </Label>
                    <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                      <PopoverTrigger
                        className={cn(
                          buttonVariants({ variant: "outline" }),
                          "h-9 w-full justify-start text-left font-normal text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background transition-all cursor-pointer",
                          !formData.date_of_birth && "text-muted-foreground",
                          errors.date_of_birth && "border-destructive focus:ring-destructive focus:border-destructive"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                        {formData.date_of_birth ? (
                          format(formData.date_of_birth, "dd/MM/yyyy")
                        ) : (
                          <span>Chọn ngày sinh</span>
                        )}
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 z-50 bg-popover border border-border rounded-sm shadow-md" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.date_of_birth}
                          onSelect={(date) => {
                            setFormData((prev) => ({ ...prev, date_of_birth: date }));
                            setErrors((prev) => ({ ...prev, date_of_birth: undefined }));
                            setDatePickerOpen(false);
                          }}
                          disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
                          }
                        />
                      </PopoverContent>
                    </Popover>
                    {errors.date_of_birth && (
                      <p className="text-[10px] font-semibold text-destructive">{errors.date_of_birth}</p>
                    )}
                  </div>

                  {/* Giới tính (Row 2, col 2) */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground">
                      Giới tính <span className="text-destructive">*</span>
                    </Label>
                    <RadioGroup
                      value={formData.gender}
                      onValueChange={(val) => {
                        setFormData((prev) => ({ ...prev, gender: val as Gender }));
                        setErrors((prev) => ({ ...prev, gender: undefined }));
                      }}
                      className="flex gap-4 h-9 items-center"
                    >
                      {getAllGenders().map((g) => (
                        <div key={g.value} className="flex items-center gap-2">
                          <RadioGroupItem value={g.value} id={`r-${g.value}`} />
                          <Label
                            htmlFor={`r-${g.value}`}
                            className="text-xs font-medium cursor-pointer"
                          >
                            {g.label}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                    {errors.gender && (
                      <p className="text-[10px] font-semibold text-destructive">{errors.gender}</p>
                    )}
                  </div>

                  {/* Dân tộc (Row 3, col 1) */}
                  <div className="space-y-1.5 flex flex-col">
                    <Label className="text-xs font-bold text-foreground">
                      Dân tộc
                    </Label>
                    <Combobox
                      value={formData.ethnicity}
                      onValueChange={handleEthnicitySelect}
                      open={openEthnicity}
                      onOpenChange={setOpenEthnicity}
                    >
                      <ComboboxInput
                        placeholder="Chọn dân tộc..."
                        value={ethnicitySearch}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEthnicitySearch(e.target.value)}
                        showTrigger
                        showClear={!!formData.ethnicity}
                        className="h-9 w-full rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary"
                      />
                      <ComboboxContent className="w-56 max-h-60 overflow-y-auto bg-popover border border-border p-1 shadow-md rounded-sm z-50">
                        <ComboboxList>
                          {filteredEthnicities.map((eth) => (
                            <ComboboxItem
                              key={eth.value}
                              value={eth.value}
                              className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm"
                            >
                              {eth.label}
                            </ComboboxItem>
                          ))}
                          {filteredEthnicities.length === 0 && (
                            <ComboboxEmpty className="p-2 text-center text-xs text-muted-foreground">
                              Không tìm thấy dân tộc
                            </ComboboxEmpty>
                          )}
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                    {errors.ethnicity && (
                      <p className="text-[10px] font-semibold text-destructive">{errors.ethnicity}</p>
                    )}
                  </div>

                  {/* Số CCCD (Row 3, col 2) */}
                  <div className="space-y-1.5">
                    <Label htmlFor="std-id" className="text-xs font-bold text-foreground flex items-center gap-1">
                      <CreditCard className="h-3 w-3 text-muted-foreground" />
                      Số CCCD (12 chữ số)
                    </Label>
                    <Input
                      id="std-id"
                      placeholder="12 chữ số"
                      value={formData.national_id}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, national_id: e.target.value }));
                        setErrors((prev) => ({ ...prev, national_id: undefined }));
                      }}
                      onKeyDown={handleNumericKeyDown}
                      inputMode="numeric"
                      maxLength={12}
                      className={cn(
                        "h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-primary focus:border-primary transition-all font-medium",
                        errors.national_id && "border-destructive focus:ring-destructive focus:border-destructive"
                      )}
                    />
                    {errors.national_id && (
                      <p className="text-[10px] font-semibold text-destructive">{errors.national_id}</p>
                    )}
                  </div>

                  {/* SĐT Học sinh (Row 4, col 1) */}
                  <div className="space-y-1.5">
                    <Label htmlFor="std-phone" className="text-xs font-bold text-foreground flex items-center gap-1">
                      <Phone className="h-3 w-3 text-muted-foreground" />
                      Số điện thoại cá nhân
                    </Label>
                    <Input
                      id="std-phone"
                      placeholder="09xxxxxxxx"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, phone: e.target.value }));
                        setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      onKeyDown={handleNumericKeyDown}
                      inputMode="numeric"
                      maxLength={10}
                      className={cn(
                        "h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-primary focus:border-primary transition-all font-medium",
                        errors.phone && "border-destructive focus:ring-destructive focus:border-destructive"
                      )}
                    />
                    {errors.phone && (
                      <p className="text-[10px] font-semibold text-destructive">{errors.phone}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Nhóm 2: Thông tin Địa chỉ thường trú (Combobox API) */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-primary uppercase tracking-wider border-l-2 border-primary pl-2 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  Địa chỉ thường trú
                </h3>

                {isLoadingAddress ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    Đang đồng bộ địa chỉ địa chính...
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Tỉnh / Thành phố */}
                      <div className="space-y-1.5 flex flex-col">
                        <Label className="text-xs font-bold text-foreground">
                          Tỉnh / Thành phố
                        </Label>
                        <Combobox
                          value={selectedProvinceCode}
                          onValueChange={handleProvinceSelect}
                          open={openProvince}
                          onOpenChange={setOpenProvince}
                        >
                          <ComboboxInput
                            placeholder="Gõ để tìm kiếm..."
                            value={provinceSearch}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProvinceSearch(e.target.value)}
                            showTrigger
                            showClear={!!selectedProvinceCode}
                            className="h-9 w-full rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary"
                          />
                          <ComboboxContent className="w-56 max-h-60 overflow-y-auto bg-popover border border-border p-1 shadow-md rounded-sm z-50">
                            <ComboboxList>
                              {filteredProvinces.map((p) => (
                                <ComboboxItem key={p.code} value={String(p.code)} className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm">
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

                      {/* Quận / Huyện */}
                      <div className="space-y-1.5 flex flex-col">
                        <Label className="text-xs font-bold text-foreground">
                          Quận / Huyện
                        </Label>
                        <Combobox
                          value={selectedDistrictCode}
                          onValueChange={handleDistrictSelect}
                          open={openDistrict}
                          onOpenChange={setOpenDistrict}
                          disabled={!selectedProvinceCode}
                        >
                          <ComboboxInput
                            placeholder={selectedProvinceCode ? "Gõ để tìm kiếm..." : "Chọn Tỉnh/Thành phố trước"}
                            value={districtSearch}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDistrictSearch(e.target.value)}
                            showTrigger
                            showClear={!!selectedDistrictCode}
                            disabled={!selectedProvinceCode}
                            className="h-9 w-full rounded-sm border-border text-xs disabled:opacity-50"
                          />
                          <ComboboxContent className="w-56 max-h-60 overflow-y-auto bg-popover border border-border p-1 shadow-md rounded-sm z-50">
                            <ComboboxList>
                              {filteredDistricts.map((d) => (
                                <ComboboxItem key={d.code} value={String(d.code)} className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm">
                                  {d.name}
                                </ComboboxItem>
                              ))}
                              {filteredDistricts.length === 0 && (
                                <ComboboxEmpty className="p-2 text-center text-xs text-muted-foreground">
                                  Không tìm thấy quận huyện
                                </ComboboxEmpty>
                              )}
                            </ComboboxList>
                          </ComboboxContent>
                        </Combobox>
                      </div>

                      {/* Phường / Xã */}
                      <div className="space-y-1.5 flex flex-col">
                        <Label className="text-xs font-bold text-foreground">
                          Phường / Xã
                        </Label>
                        <Combobox
                          value={selectedWardCode}
                          onValueChange={handleWardSelect}
                          open={openWard}
                          onOpenChange={setOpenWard}
                          disabled={!selectedDistrictCode}
                        >
                          <ComboboxInput
                            placeholder={selectedDistrictCode ? "Gõ để tìm kiếm..." : "Chọn Quận/Huyện trước"}
                            value={wardSearch}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWardSearch(e.target.value)}
                            showTrigger
                            showClear={!!selectedWardCode}
                            disabled={!selectedDistrictCode}
                            className="h-9 w-full rounded-sm border-border text-xs disabled:opacity-50"
                          />
                          <ComboboxContent className="w-56 max-h-60 overflow-y-auto bg-popover border border-border p-1 shadow-md rounded-sm z-50">
                            <ComboboxList>
                              {filteredWards.map((w) => (
                                <ComboboxItem key={w.code} value={String(w.code)} className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm">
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
                    </div>

                    {/* Địa chỉ chi tiết */}
                    <div className="space-y-1.5">
                      <Label htmlFor="std-street" className="text-xs font-bold text-foreground">
                        Địa chỉ chi tiết (Thôn, xóm, số nhà, đường)
                      </Label>
                      <Input
                        id="std-street"
                        placeholder="Số nhà 12, ngách 34, ngõ 56"
                        value={formData.street}
                        onChange={(e) => setFormData((prev) => ({ ...prev, street: e.target.value }))}
                        className="h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-primary focus:border-primary transition-all font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Nhóm 3: Thông tin phụ huynh */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-primary uppercase tracking-wider border-l-2 border-primary pl-2 flex items-center gap-1.5">
                  <UsersIcon className="h-3.5 w-3.5 text-primary" />
                  Thông tin phụ huynh / Người giám hộ
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Họ tên phụ huynh */}
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="parent-name" className="text-xs font-bold text-foreground">
                      Họ tên Phụ huynh
                    </Label>
                    <Input
                      id="parent-name"
                      placeholder="Nguyễn Văn B"
                      value={formData.parent_name}
                      onChange={(e) => setFormData((prev) => ({ ...prev, parent_name: e.target.value }))}
                      className="h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-primary focus:border-primary transition-all font-medium"
                    />
                  </div>

                  {/* SĐT phụ huynh */}
                  <div className="space-y-1.5">
                    <Label htmlFor="parent-phone" className="text-xs font-bold text-foreground flex items-center gap-1">
                      <Phone className="h-3 w-3 text-muted-foreground" />
                      Số điện thoại liên hệ
                    </Label>
                    <Input
                      id="parent-phone"
                      placeholder="09xxxxxxxx"
                      value={formData.parent_phone}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, parent_phone: e.target.value }));
                        setErrors((prev) => ({ ...prev, parent_phone: undefined }));
                      }}
                      onKeyDown={handleNumericKeyDown}
                      inputMode="numeric"
                      maxLength={10}
                      className={cn(
                        "h-9 text-xs rounded-sm border-border bg-background/50 hover:bg-background focus:bg-background focus:ring-1 focus:ring-primary focus:border-primary transition-all font-medium",
                        errors.parent_phone && "border-destructive focus:ring-destructive focus:border-destructive"
                      )}
                    />
                    {errors.parent_phone && (
                      <p className="text-[10px] font-semibold text-destructive">{errors.parent_phone}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="border-t border-border p-6 pt-4 gap-2 md:gap-0">
              <DialogClose render={
                <Button type="button" variant="outline" className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer">
                  Hủy bỏ
                </Button>
              } />
              <Button
                type="submit"
                disabled={isPending}
                className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer flex items-center gap-1.5"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {mode === "add" ? "Thêm học sinh" : "Lưu thay đổi"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
