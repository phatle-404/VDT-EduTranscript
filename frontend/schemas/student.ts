import { z } from "zod";
import { Gender } from "@/enums/gender";
import { Ethnicity } from "@/enums/ethnicity";

// Regex cho số điện thoại Việt Nam (10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09)
const phoneRegex = /^(03|05|07|08|09)\d{8}$/;

// Regex cho CCCD (12 chữ số)
const nationalIdRegex = /^\d{12}$/;

export const studentSchema = z.object({
  full_name: z
    .string()
    .min(1, "Họ và tên là bắt buộc")
    .min(2, "Họ và tên phải có ít nhất 2 ký tự")
    .max(100, "Họ và tên không được dài quá 100 ký tự"),
  gender: z.nativeEnum(Gender, {
    message: "Vui lòng chọn giới tính",
  }),
  date_of_birth: z
    .date({
      message: "Ngày sinh không hợp lệ",
    })
    .refine(
      (date) => date <= new Date(),
      "Ngày sinh không được lớn hơn ngày hiện tại",
    ),
  ethnicity: z
    .nativeEnum(Ethnicity, {
      message: "Dân tộc không hợp lệ",
    })
    .optional()
    .default(Ethnicity.KINH),
  phone: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || phoneRegex.test(val),
      "SĐT cá nhân không đúng định dạng (10 chữ số)",
    ),
  national_id: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || nationalIdRegex.test(val),
      "Số CCCD phải đúng 12 chữ số",
    ),
  parent_name: z.string().optional().or(z.literal("")),
  parent_phone: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || phoneRegex.test(val),
      "SĐT phụ huynh không đúng định dạng (10 chữ số)",
    ),
  province_code: z.string().optional().or(z.literal("")),
  ward_code: z.string().optional().or(z.literal("")),
  street: z.string().optional().or(z.literal("")),
});

export type StudentFormData = z.infer<typeof studentSchema>;
