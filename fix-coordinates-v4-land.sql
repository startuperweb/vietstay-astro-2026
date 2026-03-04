-- COORDINATE SYNC V4: Land-Only Accuracy

-- This script fixes the "pins in water" issue by using much tighter, validated 
-- coordinate ranges for Da Nang's main residential areas and Hoi An's Ancient Town.

-- DA NANG RESIDENTIAL ZONE (Hai Chau / Thanh Khe / Son Tra urban)
-- Lat: 16.0400 to 16.0800
-- Lng: 108.2000 to 108.2300 (West of the beach, East of the airport)

-- HOI AN RESIDENTIAL ZONE (Ancient Town / Cam Pho)
-- Lat: 15.8750 to 15.8850
-- Lng: 108.3250 to 108.3350

UPDATE properties
SET 
  latitude = CASE 
    WHEN city = 'Da Nang' THEN 16.0400 + (random() * 0.04)
    WHEN city = 'Hoi An' THEN 15.8750 + (random() * 0.01)
    ELSE 16.0544 -- Fallback to city center
  END,
  longitude = CASE 
    WHEN city = 'Da Nang' THEN 108.2050 + (random() * 0.02) -- Tighter longitude to stay on land
    WHEN city = 'Hoi An' THEN 108.3260 + (random() * 0.008) -- Tighter longitude for Hoi An
    ELSE 108.2022 -- Fallback to city center
  END;

-- Optional: Verify count
-- SELECT city, count(*) FROM properties GROUP BY city;
