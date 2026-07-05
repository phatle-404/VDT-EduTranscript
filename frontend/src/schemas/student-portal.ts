import { z } from "zod";

const phoneRegex = /^(03|05|07|08|09)\d{8}$/;

export const profileUpdateSchema = z.object({
  phone: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || phoneRegex.test(val),
      "Số điện thoại phải có 10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09",
    ),
  parentName: z
    .string()
    .optional()
    .or(z.literal("")),
  parentContact: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || phoneRegex.test(val),
      "SĐT phụ huynh phải có 10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09",
    ),
  provinceCode: z
    .string()
    .optional()
    .or(z.literal("")),
  wardCode: z
    .string()
    .optional()
    .or(z.literal("")),
  street: z
    .union([z.string().max(255, "Địa chỉ không được dài quá 255 ký tự"), z.literal("")])
    .optional(),
});

export type ProfileUpdateFormData = z.infer<typeof profileUpdateSchema>;
