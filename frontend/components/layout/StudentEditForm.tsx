"use client";

import * as React from "react";
import { toast } from "sonner";
import { useTransition } from "react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import {
  User,
  MapPin,
  Users as UsersIcon,
  Phone,
  Calendar as CalendarIcon,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Gender } from "@/enums/gender";
import { Ethnicity, getEthnicityLabel, getAllEthnicities } from "@/enums/ethnicity";
import { studentSchema, StudentFormData } from "@/schemas/student";
import { studentService, addressService } from "@/services";
import { StudentDetail, UpdateStudentRequest, Province, District, Ward } from "@/types";

interface StudentEditFormProps {
  student: StudentDetail;
  activeTab: "general" | "family";
  onCancel: () => void;
  onSuccess: () => void;
}

export default function StudentEditForm({
  student,
  activeTab,
  onCancel,
  onSuccess,
}: StudentEditFormProps) {
  const [isPending, startTransition] = useTransition();

  // Form states
  const [formData, setFormData] = React.useState<Omit<StudentFormData, "date_of_birth" | "ethnicity"> & { date_of_birth: Date | undefined; ethnicity: Ethnicity | undefined }>({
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


  // Ethnicity states
  const [ethnicitySearch, setEthnicitySearch] = React.useState("");
  const [openEthnicity, setOpenEthnicity] = React.useState(false);

  // Load student detail initially
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const dob = student.date_of_birth ? new Date(student.date_of_birth) : undefined;
      const gender = student.gender || Gender.MALE;
      const ethnicity = (student.ethnicity as Ethnicity) || Ethnicity.KINH;
      const phone = student.phone || "";
      const nationalId = student.national_id || "";
      const parentName = student.parent_name || "";
      const parentPhone = student.parent_phone || "";
      const province = student.province || "";
      const district = student.district || "";
      const ward = student.ward || "";
      const street = student.street || "";

      setFormData({
        full_name: student.full_name || "",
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
    }, 0);

    return () => clearTimeout(timer);
  }, [student]);


  // Load provinces list
  React.useEffect(() => {
    const fetchProvinces = async () => {
      try {
        const data = await addressService.getProvinces();
        setProvinces(data);
      } catch (err) {
        console.error("Lỗi tải danh sách tỉnh thành:", err);
      }
    };
    fetchProvinces();
  }, []);

  // Fetch districts on province change
  React.useEffect(() => {
    if (!selectedProvinceCode) {
      const timer = setTimeout(() => {
        setDistricts([]);
      }, 0);
      return () => clearTimeout(timer);
    }

    const fetchDistricts = async () => {
      try {
        const data = await addressService.getDistricts(selectedProvinceCode);
        setDistricts(data);
      } catch (err) {
        console.error("Lỗi tải danh sách quận huyện:", err);
      }
    };
    fetchDistricts();
  }, [selectedProvinceCode]);


  // Fetch wards on district change
  React.useEffect(() => {
    if (!selectedDistrictCode) {
      const timer = setTimeout(() => {
        setWards([]);
      }, 0);
      return () => clearTimeout(timer);
    }

    const fetchWards = async () => {
      try {
        const data = await addressService.getWards(selectedDistrictCode);
        setWards(data);
      } catch (err) {
        console.error("Lỗi tải danh sách phường xã:", err);
      }
    };
    fetchWards();
  }, [selectedDistrictCode]);


  // Sync address from student data once provinces are loaded
  React.useEffect(() => {
    if (provinces.length === 0 || !student) return;

    const syncAddress = async () => {
      try {
        const provName = student.province || "";
        const distName = student.district || "";
        const wardName = student.ward || "";

        const matchedProv = provinces.find(
          (p) => p.name.toLowerCase() === provName.toLowerCase()
        );
        if (matchedProv) {
          setSelectedProvinceCode(String(matchedProv.code));
          setProvinceSearch(matchedProv.name);

          const listDist = await addressService.getDistricts(matchedProv.code);
          setDistricts(listDist);

          const matchedDist = listDist.find(
            (d) => d.name.toLowerCase() === distName.toLowerCase()
          );
          if (matchedDist) {
            setSelectedDistrictCode(String(matchedDist.code));
            setDistrictSearch(matchedDist.name);

            const listWard = await addressService.getWards(matchedDist.code);
            setWards(listWard);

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
      }
    };

    syncAddress();
  }, [student, provinces]);


  // Autocomplete filtering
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

  // Address selectors
  const handleProvinceSelect = (code: string | null) => {
    if (code === null) {
      setSelectedProvinceCode("");
      setProvinceSearch("");
      setFormData((prev) => ({
        ...prev,
        province: "",
        district: "",
        ward: "",
      }));
      setSelectedDistrictCode("");
      setSelectedWardCode("");
      setDistrictSearch("");
      setWardSearch("");
      return;
    }
    setSelectedProvinceCode(code);
    const pName = provinces.find((p) => String(p.code) === code)?.name || "";
    setProvinceSearch(pName);
    setFormData((prev) => ({
      ...prev,
      province: pName,
      district: "",
      ward: "",
    }));
    setSelectedDistrictCode("");
    setSelectedWardCode("");
    setDistrictSearch("");
    setWardSearch("");
    setErrors((prev) => ({ ...prev, province: undefined }));
  };

  const handleDistrictSelect = (code: string | null) => {
    if (code === null) {
      setSelectedDistrictCode("");
      setDistrictSearch("");
      setFormData((prev) => ({
        ...prev,
        district: "",
        ward: "",
      }));
      setSelectedWardCode("");
      setWardSearch("");
      return;
    }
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
    if (code === null) {
      setSelectedWardCode("");
      setWardSearch("");
      setFormData((prev) => ({
        ...prev,
        ward: "",
      }));
      return;
    }
    setSelectedWardCode(code);
    const wName = wards.find((w) => String(w.code) === code)?.name || "";
    setWardSearch(wName);
    setFormData((prev) => ({
      ...prev,
      ward: wName,
    }));
    setErrors((prev) => ({ ...prev, ward: undefined }));
  };

  const handleEthnicitySelect = (val: string | null) => {
    if (val === null) {
      setFormData((prev) => ({
        ...prev,
        ethnicity: undefined,
      }));
      setEthnicitySearch("");
      return;
    }
    const eth = val as Ethnicity;
    setFormData((prev) => ({
      ...prev,
      ethnicity: eth,
    }));
    setEthnicitySearch(getEthnicityLabel(eth));
    setErrors((prev) => ({ ...prev, ethnicity: undefined }));
  };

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

  // Submit edits
  const handleSubmit = (e: React.FormEvent) => {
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

    const payload: UpdateStudentRequest = {
      full_name: formData.full_name,
      gender: formData.gender,
      date_of_birth: formData.date_of_birth ? format(formData.date_of_birth, "yyyy-MM-dd") : null,
      ethnicity: formData.ethnicity || null,
      phone: formData.phone || null,
      national_id: formData.national_id || null,
      parent_name: formData.parent_name || null,
      parent_phone: formData.parent_phone || null,
      province: formData.province || null,
      district: formData.district || null,
      ward: formData.ward || null,
      street: formData.street || null,
    };

    startTransition(async () => {
      try {
        const updatePromise = studentService.updateStudent(student.class_student_id, payload);
        toast.promise(updatePromise, {
          loading: "Đang lưu thay đổi...",
          success: `Đã cập nhật thành công hồ sơ của học sinh ${formData.full_name}!`,
          error: (err: unknown) => {
            const errorWithResponse = err as {
              response?: { data?: { message?: string } };
            };
            return errorWithResponse.response?.data?.message || "Đã xảy ra lỗi khi cập nhật thông tin.";
          },
        });

        await updatePromise;
        onSuccess();
      } catch (err) {
        console.error("Lỗi cập nhật học sinh:", err);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {activeTab === "general" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
          {/* Cột trái: Thông tin cá nhân */}
          <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <User className="h-4.5 w-4.5 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Sửa thông tin cá nhân</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="full_name" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Họ và tên *</Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, full_name: e.target.value }));
                    setErrors((prev) => ({ ...prev, full_name: undefined }));
                  }}
                  className={cn(
                    "h-9 rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium",
                    errors.full_name && "border-destructive focus-visible:ring-destructive"
                  )}
                  placeholder="Nhập họ và tên học sinh"
                />
                {errors.full_name && <p className="text-[10px] text-destructive font-semibold">{errors.full_name}</p>}
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Giới tính *</Label>
                <RadioGroup
                  value={formData.gender}
                  onValueChange={(val) => {
                    setFormData((prev) => ({ ...prev, gender: val as Gender }));
                    setErrors((prev) => ({ ...prev, gender: undefined }));
                  }}
                  className="flex items-center gap-4 h-9"
                >
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value={Gender.MALE} id="edit-gender-male" />
                    <Label htmlFor="edit-gender-male" className="text-xs font-semibold cursor-pointer">Nam</Label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value={Gender.FEMALE} id="edit-gender-female" />
                    <Label htmlFor="edit-gender-female" className="text-xs font-semibold cursor-pointer">Nữ</Label>
                  </div>
                </RadioGroup>
                {errors.gender && <p className="text-[10px] text-destructive font-semibold">{errors.gender}</p>}
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Ngày sinh *</Label>
                <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                  <PopoverTrigger render={
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full h-9 justify-start text-left text-xs font-medium border-border hover:bg-secondary rounded-sm",
                        !formData.date_of_birth && "text-muted-foreground",
                        errors.date_of_birth && "border-destructive text-destructive"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                      {formData.date_of_birth ? (
                        format(formData.date_of_birth, "dd/MM/yyyy", { locale: vi })
                      ) : (
                        <span>Chọn ngày sinh</span>
                      )}
                    </Button>
                  } />
                  <PopoverContent className="w-auto p-0 border border-border shadow-md rounded-sm z-50 bg-popover" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.date_of_birth}
                      onSelect={(date) => {
                        setFormData((prev) => ({ ...prev, date_of_birth: date }));
                        setErrors((prev) => ({ ...prev, date_of_birth: undefined }));
                        setDatePickerOpen(false);
                      }}
                      disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                      captionLayout="dropdown"
                    />
                  </PopoverContent>
                </Popover>
                {errors.date_of_birth && <p className="text-[10px] text-destructive font-semibold">{errors.date_of_birth}</p>}
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Dân tộc</Label>
                <Combobox
                  value={formData.ethnicity || ""}
                  onValueChange={handleEthnicitySelect}
                  open={openEthnicity}
                  onOpenChange={setOpenEthnicity}
                >
                  <ComboboxInput
                    placeholder="Tìm kiếm..."
                    value={ethnicitySearch}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEthnicitySearch(e.target.value)}
                    showTrigger
                    showClear={!!formData.ethnicity}
                    className="h-9 w-full rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium"
                  />
                  <ComboboxContent className="w-56 max-h-60 overflow-y-auto bg-popover border border-border p-1 shadow-md rounded-sm z-50">
                    <ComboboxList>
                      {filteredEthnicities.map((eth) => (
                        <ComboboxItem key={eth.value} value={eth.value} className="text-xs hover:bg-secondary cursor-pointer py-1.5 rounded-sm">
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
                {errors.ethnicity && <p className="text-[10px] text-destructive font-semibold">{errors.ethnicity}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="national_id" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Số CCCD / Định danh</Label>
                <Input
                  id="national_id"
                  value={formData.national_id}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, national_id: e.target.value }));
                    setErrors((prev) => ({ ...prev, national_id: undefined }));
                  }}
                  onKeyDown={handleNumericKeyDown}
                  maxLength={12}
                  className={cn(
                    "h-9 rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-mono",
                    errors.national_id && "border-destructive focus-visible:ring-destructive"
                  )}
                  placeholder="CCCD 12 chữ số"
                />
                {errors.national_id && <p className="text-[10px] text-destructive font-semibold">{errors.national_id}</p>}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="phone" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Số điện thoại học sinh</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, phone: e.target.value }));
                    setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  onKeyDown={handleNumericKeyDown}
                  maxLength={10}
                  className={cn(
                    "h-9 rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-mono",
                    errors.phone && "border-destructive focus-visible:ring-destructive"
                  )}
                  placeholder="SĐT cá nhân 10 chữ số"
                />
                {errors.phone && <p className="text-[10px] text-destructive font-semibold">{errors.phone}</p>}
              </div>
            </div>
          </div>

          {/* Cột phải: Địa chỉ thường trú */}
          <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <MapPin className="h-4.5 w-4.5 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Sửa địa chỉ thường trú</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Tỉnh / Thành phố</Label>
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
                    className="h-9 w-full rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium"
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

              <div className="space-y-1">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Quận / Huyện</Label>
                <Combobox
                  value={selectedDistrictCode}
                  onValueChange={handleDistrictSelect}
                  open={openDistrict}
                  onOpenChange={setOpenDistrict}
                  disabled={!selectedProvinceCode}
                >
                  <ComboboxInput
                    placeholder="Gõ để tìm kiếm..."
                    value={districtSearch}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDistrictSearch(e.target.value)}
                    showTrigger
                    showClear={!!selectedDistrictCode}
                    className="h-9 w-full rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium"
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

              <div className="space-y-1">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Phường / Xã</Label>
                <Combobox
                  value={selectedWardCode}
                  onValueChange={handleWardSelect}
                  open={openWard}
                  onOpenChange={setOpenWard}
                  disabled={!selectedDistrictCode}
                >
                  <ComboboxInput
                    placeholder="Gõ để tìm kiếm..."
                    value={wardSearch}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWardSearch(e.target.value)}
                    showTrigger
                    showClear={!!selectedWardCode}
                    className="h-9 w-full rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium"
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

              <div className="space-y-1">
                <Label htmlFor="street" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Địa chỉ chi tiết (Số nhà, đường...)</Label>
                <Input
                  id="street"
                  value={formData.street}
                  onChange={(e) => setFormData((prev) => ({ ...prev, street: e.target.value }))}
                  className="h-9 rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium"
                  placeholder="Ví dụ: Số 123, đường Nguyễn Trãi"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
          {/* Cột trái: Phụ huynh / Người giám hộ */}
          <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <UsersIcon className="h-4.5 w-4.5 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Sửa thông tin gia đình</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <Label htmlFor="parent_name" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Họ và tên phụ huynh</Label>
                <Input
                  id="parent_name"
                  value={formData.parent_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, parent_name: e.target.value }))}
                  className="h-9 rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-medium"
                  placeholder="Nhập họ tên phụ huynh"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="parent_phone" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  SĐT phụ huynh
                </Label>
                <Input
                  id="parent_phone"
                  value={formData.parent_phone}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, parent_phone: e.target.value }));
                    setErrors((prev) => ({ ...prev, parent_phone: undefined }));
                  }}
                  onKeyDown={handleNumericKeyDown}
                  maxLength={10}
                  className={cn(
                    "h-9 rounded-sm border-border text-xs focus-visible:ring-primary focus-visible:border-primary font-mono",
                    errors.parent_phone && "border-destructive focus-visible:ring-destructive"
                  )}
                  placeholder="SĐT 10 chữ số"
                />
                {errors.parent_phone && <p className="text-[10px] text-destructive font-semibold">{errors.parent_phone}</p>}
              </div>
            </div>
          </div>

          {/* Cột phải: Thông tin nhập học (view only / disabled) */}
          <div className="rounded-sm border border-border bg-card p-6 shadow-sm space-y-5 opacity-70">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <CalendarIcon className="h-4.5 w-4.5 text-muted-foreground" />
              <h3 className="text-sm font-bold text-muted-foreground">Thông tin nhập học (Không thể sửa)</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Ngày nhập học</span>
                <p className="font-semibold text-foreground py-2">{student.enrolled_date ? format(new Date(student.enrolled_date), "dd/MM/yyyy") : "—"}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Ngày kết thúc</span>
                <p className="font-semibold text-foreground py-2">{student.end_date ? format(new Date(student.end_date), "dd/MM/yyyy") : "Chưa kết thúc (Đang học)"}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={onCancel}
          className="rounded-sm text-xs font-bold border-border bg-card hover:bg-secondary active:scale-[0.98] transition-all cursor-pointer h-9 px-4"
        >
          Hủy bỏ
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="rounded-sm text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/95 active:scale-[0.98] transition-all cursor-pointer h-9 px-4 flex items-center gap-1.5"
        >
          {isPending && <Loader2 className="h-3 w-3 animate-spin" />}
          Lưu thay đổi
        </Button>
      </div>
    </form>
  );
}
