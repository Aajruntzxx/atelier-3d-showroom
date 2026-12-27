-- =============================================================================
-- Apex Atelier — Seed Data (BMW 3 Series Touring F31 + Klaten Heritage Options)
-- =============================================================================
-- IMPORTANT: Before or after running this seed, upload your compressed .glb to
-- the public `models` bucket as `bmw-f31.glb`, then replace YOUR_PROJECT_REF
-- below with your actual Supabase project reference (or update model_url in
-- Table Editor -> vehicles).

-- 1. Vehicles
insert into public.vehicles (
  id,
  slug,
  brand,
  name,
  year,
  base_price,
  model_url,
  specs,
  camera_presets,
  is_active
)
values (
  '11111111-1111-4111-8111-111111111100',
  'bmw-f31-touring',
  'BMW',
  'BMW 3 Series Touring (F31)',
  2019,
  895000000.00,
  'https://iojcmjjvezgglymvcunw.supabase.co/storage/v1/object/public/models/bmw-f31.glb',
  '{
    "horsepower": 320,
    "torque": "332 lb-ft",
    "acceleration": "4.6 s",
    "topSpeed": "155 mph",
    "drivetrain": "xDrive AWD",
    "engine": "3.0L Turbo Inline-6",
    "transmission": "8-Speed Steptronic",
    "weight": "1,630 kg",
    "range": "440 mi",
    "bodyStyle": "coupe",
    "materialMap": {
      "paint": ["f31_body"],
      "rim": ["f31_silver"],
      "seat": ["f31_leather"],
      "tire": ["f31_gum"],
      "glass": ["f31_glass", "f31_d_glass", "f31_w_glass"],
      "headlight": ["lamp", "lamp.001"],
      "taillight": ["f31_r_glass", "lamp.002", "lamp.003"]
    }
  }'::jsonb,
  null,
  true
)
on conflict (id) do update set
  slug = excluded.slug,
  brand = excluded.brand,
  name = excluded.name,
  year = excluded.year,
  base_price = excluded.base_price,
  model_url = excluded.model_url,
  specs = excluded.specs,
  camera_presets = excluded.camera_presets,
  is_active = excluded.is_active;

-- 2. Options (Global: vehicle_id = null applies to all vehicles)
insert into public.options (id, vehicle_id, category, name, code, price, metadata)
values
  -- Paint Colors (Klaten Heritage)
  ('22222222-2222-4222-8222-222222220101', null, 'paint', 'Hitam Lurik', 'hitam-lurik', 0.00, '{"hex":"#14171d","swatchLabel":"Standar Andesit"}'::jsonb),
  ('22222222-2222-4222-8222-222222220102', null, 'paint', 'Putih Kapur', 'putih-kapur', 14000000.00, '{"hex":"#ebe8e1","swatchLabel":"Pearl Mutiara"}'::jsonb),
  ('22222222-2222-4222-8222-222222220103', null, 'paint', 'Merah Terakota', 'merah-terakota', 38000000.00, '{"hex":"#b84d32","swatchLabel":"Warisan Bayat"}'::jsonb),
  ('22222222-2222-4222-8222-222222220104', null, 'paint', 'Biru Tirta', 'biru-tirta', 32000000.00, '{"hex":"#1b5c74","swatchLabel":"Inspirasi Umbul"}'::jsonb),
  ('22222222-2222-4222-8222-222222220105', null, 'paint', 'Hijau Sawah', 'hijau-sawah', 42000000.00, '{"hex":"#1f4d3b","swatchLabel":"Bespoke Merapi"}'::jsonb),
  ('22222222-2222-4222-8222-222222220106', null, 'paint', 'Perak Candi', 'perak-candi', 19000000.00, '{"hex":"#98a1ac","swatchLabel":"Metalik Halus"}'::jsonb),
  ('22222222-2222-4222-8222-222222220107', null, 'paint', 'Kuning Senja', 'kuning-senja', 45000000.00, '{"hex":"#c87228","swatchLabel":"Edisi Plaosan"}'::jsonb),
  ('22222222-2222-4222-8222-222222220108', null, 'paint', 'Abu Andesit', 'abu-andesit', 24000000.00, '{"hex":"#5e646e","swatchLabel":"Satin Mineral"}'::jsonb),

  -- Paint Finishes
  ('22222222-2222-4222-8222-222222220201', null, 'finish', 'Solid', 'solid', 0.00, '{"metalness":0.08,"roughness":0.14,"clearcoat":0.92,"clearcoatRoughness":0.05,"description":"Cat solid mengilap klasik"}'::jsonb),
  ('22222222-2222-4222-8222-222222220202', null, 'finish', 'Metallic', 'metallic', 18000000.00, '{"metalness":0.86,"roughness":0.22,"clearcoat":0.92,"clearcoatRoughness":0.08,"description":"Pantulan metalik dalam dan tajam"}'::jsonb),
  ('22222222-2222-4222-8222-222222220203', null, 'finish', 'Matte', 'matte', 35000000.00, '{"metalness":0.18,"roughness":0.72,"clearcoat":0.08,"clearcoatRoughness":0.6,"description":"Finishing satin stealth tanpa kilap berlebih"}'::jsonb),
  ('22222222-2222-4222-8222-222222220204', null, 'finish', 'Pearl', 'pearl', 28000000.00, '{"metalness":0.56,"roughness":0.18,"clearcoat":1.0,"clearcoatRoughness":0.04,"description":"Efek mutiara lembut berlapis"}'::jsonb),

  -- Exterior Trim (Chrome Delete)
  ('22222222-2222-4222-8222-222222220601', null, 'trim', 'Chrome', 'chrome', 0.00, '{"description":"Lis jendela & grille krom standar"}'::jsonb),
  ('22222222-2222-4222-8222-222222220602', null, 'trim', 'Gloss Black', 'gloss-black', 10000000.00, '{"description":"Shadowline gloss black sporty"}'::jsonb),
  ('22222222-2222-4222-8222-222222220603', null, 'trim', 'Carbon', 'carbon', 23000000.00, '{"description":"Aksen serat karbon woven"}'::jsonb),

  -- Window Tint (Kaca Film)
  ('22222222-2222-4222-8222-222222220701', null, 'tint', 'Bening', 'clear', 0.00, '{"tint":0,"description":"Kaca jernih standar pabrik"}'::jsonb),
  ('22222222-2222-4222-8222-222222220702', null, 'tint', '40%', 'tint-40', 5500000.00, '{"tint":0.4,"description":"Kegelapan ringan 40%"}'::jsonb),
  ('22222222-2222-4222-8222-222222220703', null, 'tint', '60%', 'tint-60', 8500000.00, '{"tint":0.6,"description":"Kegelapan medium 60%"}'::jsonb),
  ('22222222-2222-4222-8222-222222220704', null, 'tint', 'Limo', 'limo', 12500000.00, '{"tint":0.92,"description":"Privasi penuh 92% limo tint"}'::jsonb),

  -- Wheels
  ('22222222-2222-4222-8222-222222220301', null, 'wheel', 'Strada 5-Spoke', 'five-spoke', 0.00, '{"size":"18\"","description":"Forged split 5-spoke alloy","rimColor":"#c8cfd8","caliperColor":"#dc2626"}'::jsonb),
  ('22222222-2222-4222-8222-222222220302', null, 'wheel', 'Turbine Aero', 'turbine', 42000000.00, '{"size":"19\"","description":"Directional aero-blade forged","rimColor":"#4b525c","caliperColor":"#eab308"}'::jsonb),
  ('22222222-2222-4222-8222-222222220303', null, 'wheel', 'Chrono Y-Mesh', 'mesh', 54000000.00, '{"size":"20\"","description":"Center-lock motorsport mesh","rimColor":"#a68256","caliperColor":"#2563eb"}'::jsonb),

  -- Brake Calipers
  ('22222222-2222-4222-8222-222222220801', null, 'caliper', 'Merah', 'red', 0.00, '{"hex":"#dc2626"}'::jsonb),
  ('22222222-2222-4222-8222-222222220802', null, 'caliper', 'Kuning', 'yellow', 7000000.00, '{"hex":"#eab308"}'::jsonb),
  ('22222222-2222-4222-8222-222222220803', null, 'caliper', 'Biru', 'blue', 7000000.00, '{"hex":"#2563eb"}'::jsonb),
  ('22222222-2222-4222-8222-222222220804', null, 'caliper', 'Hitam', 'black', 4000000.00, '{"hex":"#181a1f"}'::jsonb),
  ('22222222-2222-4222-8222-222222220805', null, 'caliper', 'Hijau', 'green', 8000000.00, '{"hex":"#16a34a"}'::jsonb),

  -- Interior Seats
  ('22222222-2222-4222-8222-222222220401', null, 'interior_seat', 'Hitam Kulit', 'hitam', 0.00, '{"hex":"#1c1f26","seatColor":"#1c1f26","trimColor":"#2b303a","accentColor":"#C96846","roughness":0.78,"material":"Dakota Leather"}'::jsonb),
  ('22222222-2222-4222-8222-222222220402', null, 'interior_seat', 'Tan / Cognac', 'cognac', 38000000.00, '{"hex":"#8b552e","seatColor":"#8b552e","trimColor":"#29201a","accentColor":"#c78d5f","roughness":0.52,"material":"Full-Grain Leather"}'::jsonb),
  ('22222222-2222-4222-8222-222222220403', null, 'interior_seat', 'Krem Merino', 'krem', 46000000.00, '{"hex":"#d8d0c0","seatColor":"#d8d0c0","trimColor":"#23272e","accentColor":"#9aa1ab","roughness":0.48,"material":"Merino Leather"}'::jsonb),
  ('22222222-2222-4222-8222-222222220404', null, 'interior_seat', 'Merah Track', 'merah', 33000000.00, '{"hex":"#7c2026","seatColor":"#7c2026","trimColor":"#181a1f","accentColor":"#b83c48","roughness":0.74,"material":"Sport Leather"}'::jsonb),

  -- Interior Dashboard Trim
  ('22222222-2222-4222-8222-222222220901', null, 'interior_trim', 'Piano Black', 'piano-black', 0.00, '{"description":"Gloss black trim konsol & dasbor"}'::jsonb),
  ('22222222-2222-4222-8222-222222220902', null, 'interior_trim', 'Brushed Alu', 'brushed-aluminum', 9500000.00, '{"description":"Aluminium sikat satin elegan"}'::jsonb),
  ('22222222-2222-4222-8222-222222220903', null, 'interior_trim', 'Carbon Fiber', 'carbon', 19000000.00, '{"description":"Serat karbon M-Performance"}'::jsonb),
  ('22222222-2222-4222-8222-222222220904', null, 'interior_trim', 'Wood Veneer', 'wood', 15000000.00, '{"description":"Aksen kayu walnut klasik"}'::jsonb),

  -- Studio Presets (Klaten Heritage)
  ('22222222-2222-4222-8222-222222220501', null, 'studio', 'Malam Andesit', 'dark-studio', 0.00, '{"bgTop":"#08090c","bgBottom":"#14171c","floorColor":"#0e1014","envPreset":"city","intensity":0.65,"theme":"dark","description":"Studio gelap dramatis dengan sorot lembut di atas batu andesit"}'::jsonb),
  ('22222222-2222-4222-8222-222222220502', null, 'studio', 'Pagi Umbul', 'daylight-gallery', 0.00, '{"bgTop":"#8f969e","bgBottom":"#adb3b9","floorColor":"#989fa6","envPreset":"studio","intensity":0.46,"theme":"light","description":"Cahaya pagi teduh sejuk seperti kabut lembut di Umbul"}'::jsonb),
  ('22222222-2222-4222-8222-222222220503', null, 'studio', 'Senja Plaosan', 'sunset-loft', 0.00, '{"bgTop":"#120d10","bgBottom":"#3e231c","floorColor":"#151012","envPreset":"sunset","intensity":0.72,"theme":"dark","description":"Nuansa emas hangat senja dengan bayangan panjang elegan"}'::jsonb)
on conflict (id) do update set
  vehicle_id = excluded.vehicle_id,
  category = excluded.category,
  name = excluded.name,
  code = excluded.code,
  price = excluded.price,
  metadata = excluded.metadata;
