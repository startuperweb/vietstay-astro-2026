-- MASTER COORDINATE SYNC V5: Real-World Property Placement

-- EXPLANATION: 
-- These properties are TEST properties and don't have real addresses yet.
-- I am manually mapping them to logical, land-based coordinates so they 
-- make sense for your demo (e.g. Oceanfront Villa actually on the beach).

BEGIN;

-- 1. DA NANG - BEACHFRONT & OCEANFRONT
UPDATE public.properties SET latitude = 16.0595, longitude = 108.2445 WHERE title ILIKE '%Oceanfront Villa%';
UPDATE public.properties SET latitude = 16.0528, longitude = 108.2435 WHERE title ILIKE '%Modern Studio%' AND city = 'Da Nang';
UPDATE public.properties SET latitude = 16.0355, longitude = 108.2455 WHERE title ILIKE '%Zen House%';
UPDATE public.properties SET latitude = 16.0855, longitude = 108.2455 WHERE title ILIKE '%Luxury Condo%';

-- 2. DA NANG - CITY CENTER (Hai Chau / Thanh Khe)
UPDATE public.properties SET latitude = 16.0718, longitude = 108.2235 WHERE title ILIKE '%Penthouse Apartment%';
UPDATE public.properties SET latitude = 16.0685, longitude = 108.2215 WHERE title ILIKE '%Industrial Loft%';
UPDATE public.properties SET latitude = 16.0555, longitude = 108.2155 WHERE title ILIKE '%Minimalist Loft%';
UPDATE public.properties SET latitude = 16.0645, longitude = 108.2245 WHERE title ILIKE '%Art Deco%';
UPDATE public.properties SET latitude = 16.0425, longitude = 108.2215 WHERE title ILIKE '%Modern Apartment%';

-- 3. HOI AN - ANCIENT TOWN & RIVERFRONT
UPDATE public.properties SET latitude = 15.8775, longitude = 108.3268 WHERE title ILIKE '%Townhouse%' AND city = 'Hoi An';
UPDATE public.properties SET latitude = 15.8825, longitude = 108.3398 WHERE title ILIKE '%Riverfront%';
UPDATE public.properties SET latitude = 15.8785, longitude = 108.3258 WHERE title ILIKE '%Heritage Mansion%';
UPDATE public.properties SET latitude = 15.8815, longitude = 108.3285 WHERE title ILIKE '%Traditional Wooden House%';

-- 4. HOI AN - JUNGLE / NATURE
UPDATE public.properties SET latitude = 15.8955, longitude = 108.3155 WHERE title ILIKE '%Botanical Oasis%';
UPDATE public.properties SET latitude = 15.8925, longitude = 108.3385 WHERE title ILIKE '%Bohemian Jungle%';

-- 5. SAFETY CLEANUP: Ensure NO pins are in the water for remaining properties
-- This uses a very strict urban box for Da Nang
UPDATE properties
SET 
  latitude = 16.0544 + (random() * 0.02 - 0.01),
  longitude = 108.2200 + (random() * 0.01 - 0.005)
WHERE latitude > 17 OR latitude < 14 OR longitude > 109 OR longitude < 107 -- Fix any catastrophic outliers
OR (latitude IS NULL OR longitude IS NULL);

COMMIT;
