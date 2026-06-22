-- CreateEnum: Ethnicity
CREATE TYPE "Ethnicity" AS ENUM (
  'KINH',
  'TAY',
  'THAI',
  'MUONG',
  'KHMER',
  'HMONG',
  'NUNG',
  'DAO',
  'HOA',
  'GIA_RAI',
  'E_DE',
  'BA_NA',
  'XO_DANG',
  'SAN_CHAY',
  'CO_HO',
  'SAN_DIU',
  'CHAM',
  'HRE',
  'RA_GLAI',
  'MNONG',
  'XTIENG',
  'BRU_VAN_KIEU',
  'THO',
  'KHO_MU',
  'CO_TU',
  'GIAY',
  'GIE_TRIENG',
  'TA_OI',
  'MA',
  'CO',
  'CHO_RO',
  'XINH_MUN',
  'HA_NHI',
  'CHU_RU',
  'LAO',
  'KHANG',
  'LA_CHI',
  'PHU_LA',
  'LA_HU',
  'LA_HA',
  'PA_THEN',
  'CHUT',
  'LU',
  'LO_LO',
  'MANG',
  'CO_LAO',
  'BO_Y',
  'CONG',
  'NGAI',
  'SI_LA',
  'PU_PEO',
  'RO_MAM',
  'BRAU',
  'O_DU',
  'KHAC'
);

-- AlterTable: Convert ethnicity column from text to Ethnicity enum
-- Step 1: Add new column with the enum type
ALTER TABLE "Students" ADD COLUMN "ethnicity_new" "Ethnicity";

-- Step 2: Migrate existing data - map Vietnamese strings to enum values
UPDATE "Students" SET "ethnicity_new" = CASE "ethnicity"
  WHEN 'Kinh'          THEN 'KINH'::"Ethnicity"
  WHEN 'Tày'           THEN 'TAY'::"Ethnicity"
  WHEN 'Thái'          THEN 'THAI'::"Ethnicity"
  WHEN 'Mường'         THEN 'MUONG'::"Ethnicity"
  WHEN 'Khmer'         THEN 'KHMER'::"Ethnicity"
  WHEN 'H''Mông'       THEN 'HMONG'::"Ethnicity"
  WHEN 'Nùng'          THEN 'NUNG'::"Ethnicity"
  WHEN 'Dao'           THEN 'DAO'::"Ethnicity"
  WHEN 'Hoa'           THEN 'HOA'::"Ethnicity"
  WHEN 'Gia Rai'       THEN 'GIA_RAI'::"Ethnicity"
  WHEN 'Ê Đê'          THEN 'E_DE'::"Ethnicity"
  WHEN 'Ba Na'         THEN 'BA_NA'::"Ethnicity"
  WHEN 'Xơ Đăng'       THEN 'XO_DANG'::"Ethnicity"
  WHEN 'Sán Chay'      THEN 'SAN_CHAY'::"Ethnicity"
  WHEN 'Cơ Ho'         THEN 'CO_HO'::"Ethnicity"
  WHEN 'Sán Dìu'       THEN 'SAN_DIU'::"Ethnicity"
  WHEN 'Chăm'          THEN 'CHAM'::"Ethnicity"
  WHEN 'Hrê'           THEN 'HRE'::"Ethnicity"
  WHEN 'Ra Glai'       THEN 'RA_GLAI'::"Ethnicity"
  WHEN 'M''Nông'       THEN 'MNONG'::"Ethnicity"
  WHEN 'Xtiêng'        THEN 'XTIENG'::"Ethnicity"
  WHEN 'Bru - Vân Kiều' THEN 'BRU_VAN_KIEU'::"Ethnicity"
  WHEN 'Thổ'           THEN 'THO'::"Ethnicity"
  WHEN 'Khơ Mú'        THEN 'KHO_MU'::"Ethnicity"
  WHEN 'Cơ Tu'         THEN 'CO_TU'::"Ethnicity"
  WHEN 'Giáy'          THEN 'GIAY'::"Ethnicity"
  WHEN 'Giẻ Triêng'    THEN 'GIE_TRIENG'::"Ethnicity"
  WHEN 'Tà Ôi'         THEN 'TA_OI'::"Ethnicity"
  WHEN 'Mạ'            THEN 'MA'::"Ethnicity"
  WHEN 'Co'            THEN 'CO'::"Ethnicity"
  WHEN 'Chơ Ro'        THEN 'CHO_RO'::"Ethnicity"
  WHEN 'Xinh Mun'      THEN 'XINH_MUN'::"Ethnicity"
  WHEN 'Hà Nhì'        THEN 'HA_NHI'::"Ethnicity"
  WHEN 'Chu Ru'        THEN 'CHU_RU'::"Ethnicity"
  WHEN 'Lào'           THEN 'LAO'::"Ethnicity"
  WHEN 'Kháng'         THEN 'KHANG'::"Ethnicity"
  WHEN 'La Chí'        THEN 'LA_CHI'::"Ethnicity"
  WHEN 'Phù Lá'        THEN 'PHU_LA'::"Ethnicity"
  WHEN 'La Hủ'         THEN 'LA_HU'::"Ethnicity"
  WHEN 'La Ha'         THEN 'LA_HA'::"Ethnicity"
  WHEN 'Pà Thẻn'       THEN 'PA_THEN'::"Ethnicity"
  WHEN 'Chứt'          THEN 'CHUT'::"Ethnicity"
  WHEN 'Lự'            THEN 'LU'::"Ethnicity"
  WHEN 'Lô Lô'         THEN 'LO_LO'::"Ethnicity"
  WHEN 'Mảng'          THEN 'MANG'::"Ethnicity"
  WHEN 'Cờ Lao'        THEN 'CO_LAO'::"Ethnicity"
  WHEN 'Bố Y'          THEN 'BO_Y'::"Ethnicity"
  WHEN 'Cống'          THEN 'CONG'::"Ethnicity"
  WHEN 'Ngái'          THEN 'NGAI'::"Ethnicity"
  WHEN 'Si La'         THEN 'SI_LA'::"Ethnicity"
  WHEN 'Pu Péo'        THEN 'PU_PEO'::"Ethnicity"
  WHEN 'Rơ Măm'        THEN 'RO_MAM'::"Ethnicity"
  WHEN 'Brâu'          THEN 'BRAU'::"Ethnicity"
  WHEN 'Ơ Đu'          THEN 'O_DU'::"Ethnicity"
  WHEN 'Khác'          THEN 'KHAC'::"Ethnicity"
  ELSE NULL
END
WHERE "ethnicity" IS NOT NULL;

-- Step 3: Drop old column, rename new column
ALTER TABLE "Students" DROP COLUMN "ethnicity";
ALTER TABLE "Students" RENAME COLUMN "ethnicity_new" TO "ethnicity";
