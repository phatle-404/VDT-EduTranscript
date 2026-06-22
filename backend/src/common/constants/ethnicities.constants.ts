import { Ethnicity } from '@prisma/client';

/**
 * All valid Ethnicity enum values exported from Prisma.
 * Used for validation in DTOs (@IsEnum) and Excel import mapping.
 */
export { Ethnicity };

/**
 * Map từ chuỗi tiếng Việt (Excel import) → Ethnicity enum.
 * Hỗ trợ cả tên chính thức và các biến thể thường gặp.
 */
export const ETHNICITY_LABEL_MAP: Record<string, Ethnicity> = {
  'Kinh': Ethnicity.KINH,
  'Tày': Ethnicity.TAY,
  'Thái': Ethnicity.THAI,
  'Mường': Ethnicity.MUONG,
  'Khmer': Ethnicity.KHMER,
  "H'Mông": Ethnicity.HMONG,
  'Nùng': Ethnicity.NUNG,
  'Dao': Ethnicity.DAO,
  'Hoa': Ethnicity.HOA,
  'Gia Rai': Ethnicity.GIA_RAI,
  'Ê Đê': Ethnicity.E_DE,
  'Ba Na': Ethnicity.BA_NA,
  'Xơ Đăng': Ethnicity.XO_DANG,
  'Sán Chay': Ethnicity.SAN_CHAY,
  'Cơ Ho': Ethnicity.CO_HO,
  'Sán Dìu': Ethnicity.SAN_DIU,
  'Chăm': Ethnicity.CHAM,
  'Hrê': Ethnicity.HRE,
  'Ra Glai': Ethnicity.RA_GLAI,
  "M'Nông": Ethnicity.MNONG,
  'Xtiêng': Ethnicity.XTIENG,
  'Bru - Vân Kiều': Ethnicity.BRU_VAN_KIEU,
  'Thổ': Ethnicity.THO,
  'Khơ Mú': Ethnicity.KHO_MU,
  'Cơ Tu': Ethnicity.CO_TU,
  'Giáy': Ethnicity.GIAY,
  'Giẻ Triêng': Ethnicity.GIE_TRIENG,
  'Tà Ôi': Ethnicity.TA_OI,
  'Mạ': Ethnicity.MA,
  'Co': Ethnicity.CO,
  'Chơ Ro': Ethnicity.CHO_RO,
  'Xinh Mun': Ethnicity.XINH_MUN,
  'Hà Nhì': Ethnicity.HA_NHI,
  'Chu Ru': Ethnicity.CHU_RU,
  'Lào': Ethnicity.LAO,
  'Kháng': Ethnicity.KHANG,
  'La Chí': Ethnicity.LA_CHI,
  'Phù Lá': Ethnicity.PHU_LA,
  'La Hủ': Ethnicity.LA_HU,
  'La Ha': Ethnicity.LA_HA,
  'Pà Thẻn': Ethnicity.PA_THEN,
  'Chứt': Ethnicity.CHUT,
  'Lự': Ethnicity.LU,
  'Lô Lô': Ethnicity.LO_LO,
  'Mảng': Ethnicity.MANG,
  'Cờ Lao': Ethnicity.CO_LAO,
  'Bố Y': Ethnicity.BO_Y,
  'Cống': Ethnicity.CONG,
  'Ngái': Ethnicity.NGAI,
  'Si La': Ethnicity.SI_LA,
  'Pu Péo': Ethnicity.PU_PEO,
  'Rơ Măm': Ethnicity.RO_MAM,
  'Brâu': Ethnicity.BRAU,
  'Ơ Đu': Ethnicity.O_DU,
  'Khác': Ethnicity.KHAC,
};

/**
 * Parse a Vietnamese ethnicity string from Excel to Ethnicity enum.
 * Returns undefined if not found (will be handled by DTO validation).
 */
export function parseEthnicityFromLabel(label: string): Ethnicity | undefined {
  return ETHNICITY_LABEL_MAP[label.trim()] ?? undefined;
}
