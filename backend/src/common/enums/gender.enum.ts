import { Gender } from '@prisma/client';

export { Gender };

/**
 * Map từ chuỗi tiếng Việt/tiếng Anh (Excel import) → Gender enum.
 * Hỗ trợ cả tên tiếng Việt, tiếng Anh và biến thể không dấu.
 */
export const GENDER_LABEL_MAP: Record<string, Gender> = {
  Nam: Gender.MALE,
  Nữ: Gender.FEMALE,
  Male: Gender.MALE,
  Female: Gender.FEMALE,
  Nu: Gender.FEMALE,
};

// Create a lowercased map for fast case-insensitive lookup
const GENDER_LOWERCASE_MAP: Record<string, Gender> = {};
for (const [key, value] of Object.entries(GENDER_LABEL_MAP)) {
  GENDER_LOWERCASE_MAP[key.toLowerCase()] = value;
}

/**
 * Parse a gender string from Excel to Gender enum.
 * Returns undefined if not found.
 */
export function parseGenderFromLabel(label: string): Gender | undefined {
  if (!label) return undefined;
  return GENDER_LOWERCASE_MAP[label.trim().toLowerCase()] ?? undefined;
}
