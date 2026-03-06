
-- Step 1: Drop the area column from the properties table
ALTER TABLE "public"."properties" DROP COLUMN "area";

-- Step 2: Drop the old area_type enum
DROP TYPE "public"."area_type";

-- Step 3: Recreate the area_type enum with the new values
CREATE TYPE "public"."area_type" AS ENUM (
    'An Hải',
    'An Khê',
    'Cẩm Lệ',
    'Hải Châu',
    'Hải Vân',
    'Hòa Cường',
    'Hòa Khánh',
    'Hòa Minh',
    'Hòa Quý',
    'Hòa Thuận Đông',
    'Hòa Thuận Tây',
    'Hòa Xuân',
    'Khuê Trung',
    'Liên Chiểu',
    'Nam Dương',
    'Ngũ Hành Sơn',
    'Nại Hiên Đông',
    'Phước Mỹ',
    'Sơn Trà',
    'Thạc Gián',
    'Thạch Thang',
    'Thanh Khê',
    'Vĩnh Trung'
);

-- Step 4: Re-add the area column to the properties table
ALTER TABLE "public"."properties" ADD COLUMN "area" "public"."area_type";

-- Step 5: Add 'Hoi An' to city_type if it doesn't exist
ALTER TYPE "public"."city_type" ADD VALUE IF NOT EXISTS 'Hoi An';
