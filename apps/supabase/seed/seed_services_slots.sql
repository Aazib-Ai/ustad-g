-- ══════════════════════════════════════════════════════════════════
-- Ustad G — Seed Data (Part 2: Services + Slots)
-- ══════════════════════════════════════════════════════════════════
-- Appended to seed_data.sql after providers are inserted.
-- ══════════════════════════════════════════════════════════════════


-- ──────────────────────────────────────────────────────────────────
-- PROVIDER SERVICES (2-3 per provider, 70+ total)
-- ──────────────────────────────────────────────────────────────────

INSERT INTO provider_services (provider_id, service_name, description, base_price) VALUES

-- Lahore AC Masters (★ demo provider)
('b0000000-0000-0000-0000-000000000001', 'AC Installation', 'Complete split AC installation with copper piping', 3500),
('b0000000-0000-0000-0000-000000000001', 'AC Repair & Service', 'Diagnosis, repair, and deep cleaning of all AC types', 2000),
('b0000000-0000-0000-0000-000000000001', 'AC Gas Refill', 'R-410A and R-22 gas charging with leak detection', 1500),

-- Frosty Cool AC
('b0000000-0000-0000-0000-000000000002', 'AC Installation', 'Split and window AC installation', 4000),
('b0000000-0000-0000-0000-000000000002', 'AC Maintenance', 'Seasonal AC servicing and filter cleaning', 2500),

-- Arctic Breeze
('b0000000-0000-0000-0000-000000000003', 'AC Repair', 'All brands AC repair services', 2200),
('b0000000-0000-0000-0000-000000000003', 'AC Deep Cleaning', 'Full disassembly and chemical wash', 3000),

-- CoolAir Solutions
('b0000000-0000-0000-0000-000000000004', 'Central AC Service', 'Central air conditioning maintenance', 5000),
('b0000000-0000-0000-0000-000000000004', 'AC Installation', 'Inverter AC installation', 4500),

-- PowerFix Electricals
('b0000000-0000-0000-0000-000000000005', 'Wiring & Rewiring', 'Complete house wiring and rewiring', 3000),
('b0000000-0000-0000-0000-000000000005', 'Switchboard Installation', 'Modern switchboard setup with MCB', 1500),
('b0000000-0000-0000-0000-000000000005', 'Generator Repair', 'Generator servicing and repair', 2500),

-- BrightWire Electric
('b0000000-0000-0000-0000-000000000006', 'Electrical Inspection', 'Full home electrical safety inspection', 1200),
('b0000000-0000-0000-0000-000000000006', 'LED Installation', 'LED lighting and panel installation', 800),

-- VoltMaster
('b0000000-0000-0000-0000-000000000007', 'UPS Installation', 'UPS and inverter setup', 2000),
('b0000000-0000-0000-0000-000000000007', 'Electrical Repair', 'General electrical troubleshooting', 1500),

-- SparkPro
('b0000000-0000-0000-0000-000000000008', 'Smart Home Wiring', 'Smart switches and automation wiring', 3500),
('b0000000-0000-0000-0000-000000000008', 'Fan Installation', 'Ceiling and exhaust fan installation', 900),

-- AquaFix Plumbing
('b0000000-0000-0000-0000-000000000009', 'Pipe Repair', 'Water pipe leak repair and replacement', 1000),
('b0000000-0000-0000-0000-000000000009', 'Bathroom Fitting', 'Complete bathroom fixture installation', 2500),
('b0000000-0000-0000-0000-000000000009', 'Water Tank Cleaning', 'Underground and overhead tank cleaning', 1500),

-- FlowRight Plumbers
('b0000000-0000-0000-0000-000000000010', 'Drain Cleaning', 'Blocked drain and sewer line clearing', 1200),
('b0000000-0000-0000-0000-000000000010', 'Geyser Installation', 'Water heater installation and repair', 2000),

-- PipeMaster
('b0000000-0000-0000-0000-000000000011', 'Water Line Installation', 'New water line laying', 3000),
('b0000000-0000-0000-0000-000000000011', 'Leak Detection', 'Non-invasive leak detection service', 1500),

-- DrainPro
('b0000000-0000-0000-0000-000000000012', 'Sewage Repair', 'Sewage line repair and maintenance', 2000),
('b0000000-0000-0000-0000-000000000012', 'Tap Installation', 'Kitchen and bathroom tap replacement', 800),

-- BrightMinds Academy
('b0000000-0000-0000-0000-000000000013', 'Mathematics Tutoring', 'O/A Level and FSc Mathematics', 2500),
('b0000000-0000-0000-0000-000000000013', 'Science Tutoring', 'Physics, Chemistry, Biology', 2500),
('b0000000-0000-0000-0000-000000000013', 'English Language', 'IELTS prep and conversational English', 3000),

-- EduPro
('b0000000-0000-0000-0000-000000000014', 'Computer Science Tutoring', 'Programming and CS fundamentals', 2000),
('b0000000-0000-0000-0000-000000000014', 'Mathematics Tutoring', 'Matric and intermediate level', 1800),

-- LearnSmart
('b0000000-0000-0000-0000-000000000015', 'Quran Tutoring', 'Quran reading with Tajweed', 1500),
('b0000000-0000-0000-0000-000000000015', 'Urdu Language', 'Urdu grammar and composition', 1200),

-- KnowledgeHub
('b0000000-0000-0000-0000-000000000016', 'Home Tutoring Package', 'All subjects for grades 6-10', 3500),
('b0000000-0000-0000-0000-000000000016', 'Test Preparation', 'Entry test and competitive exam prep', 4000),

-- GlowUp Beauty
('b0000000-0000-0000-0000-000000000017', 'Bridal Makeup', 'Complete bridal makeup with hairstyling', 8000),
('b0000000-0000-0000-0000-000000000017', 'Facial Treatment', 'Deep cleansing and brightening facial', 3000),
('b0000000-0000-0000-0000-000000000017', 'Mehndi Application', 'Intricate bridal and party mehndi', 2500),

-- Radiance Beauty
('b0000000-0000-0000-0000-000000000018', 'Hair Styling', 'Cuts, coloring, and keratin treatment', 3500),
('b0000000-0000-0000-0000-000000000018', 'Manicure & Pedicure', 'Gel and classic nail services', 2000),

-- Silk & Shine
('b0000000-0000-0000-0000-000000000019', 'Party Makeup', 'Evening and party makeup', 4000),
('b0000000-0000-0000-0000-000000000019', 'Waxing Services', 'Full body waxing services', 2500),

-- Elegance Beauty
('b0000000-0000-0000-0000-000000000020', 'Skin Care Package', 'Monthly skincare routine package', 5000),
('b0000000-0000-0000-0000-000000000020', 'Threading & Bleach', 'Face threading and bleach', 1000),

-- SparkleClean
('b0000000-0000-0000-0000-000000000021', 'Deep Home Cleaning', 'Full house deep cleaning service', 4000),
('b0000000-0000-0000-0000-000000000021', 'Kitchen Cleaning', 'Kitchen deep clean with degreasing', 2000),

-- FreshHome
('b0000000-0000-0000-0000-000000000022', 'Office Cleaning', 'Commercial office cleaning', 3500),
('b0000000-0000-0000-0000-000000000022', 'Carpet Cleaning', 'Deep carpet shampooing', 2500),

-- PureShine
('b0000000-0000-0000-0000-000000000023', 'Move-in Cleaning', 'Pre/post move-in deep clean', 3000),
('b0000000-0000-0000-0000-000000000023', 'Sofa Cleaning', 'Upholstery and sofa cleaning', 1500),

-- WoodCraft Masters
('b0000000-0000-0000-0000-000000000024', 'Custom Furniture', 'Built-to-order wooden furniture', 8000),
('b0000000-0000-0000-0000-000000000024', 'Door & Window Repair', 'Wooden door and window fixing', 2500),

-- FineCraft
('b0000000-0000-0000-0000-000000000025', 'Kitchen Cabinets', 'Custom kitchen cabinet design', 10000),
('b0000000-0000-0000-0000-000000000025', 'Wood Polishing', 'Furniture polishing and refinishing', 3000),

-- TimberTech
('b0000000-0000-0000-0000-000000000026', 'Wardrobe Installation', 'Built-in wardrobe construction', 7000),
('b0000000-0000-0000-0000-000000000026', 'Shelving & Racks', 'Custom wall shelves and racks', 2000),

-- AutoFix Garage
('b0000000-0000-0000-0000-000000000027', 'Engine Repair', 'Complete engine overhaul and repair', 5000),
('b0000000-0000-0000-0000-000000000027', 'Oil Change & Service', 'Full car service with oil change', 2500),
('b0000000-0000-0000-0000-000000000027', 'Brake Service', 'Brake pad replacement and alignment', 1800),

-- SpeedWrench
('b0000000-0000-0000-0000-000000000028', 'Car AC Repair', 'Automotive AC gas refill and repair', 3000),
('b0000000-0000-0000-0000-000000000028', 'Suspension Repair', 'Shock absorber and suspension work', 4000),

-- GearUp Auto
('b0000000-0000-0000-0000-000000000029', 'Tire Service', 'Tire change, balancing, and alignment', 1500),
('b0000000-0000-0000-0000-000000000029', 'Battery Service', 'Battery testing and replacement', 1200),

-- TurboTech
('b0000000-0000-0000-0000-000000000030', 'Car Wash & Detailing', 'Premium car wash with interior detail', 2000),
('b0000000-0000-0000-0000-000000000030', 'Denting & Painting', 'Body work, denting, and paint job', 5000);


-- ──────────────────────────────────────────────────────────────────
-- AVAILABILITY SLOTS
-- ──────────────────────────────────────────────────────────────────
-- Uses CURRENT_DATE + n for relative dates (never expire in dev).
-- Pattern: 3-5 slots per provider per day, 7 days.
-- Lahore AC Masters (b..01) gets explicit tomorrow morning slots for demo.
-- ──────────────────────────────────────────────────────────────────

-- ★ Lahore AC Masters — Demo-critical slots (tomorrow morning)
INSERT INTO availability_slots (provider_id, slot_date, start_time, end_time, status) VALUES
('b0000000-0000-0000-0000-000000000001', CURRENT_DATE + 1, '09:00', '10:00', 'available'),
('b0000000-0000-0000-0000-000000000001', CURRENT_DATE + 1, '10:00', '11:00', 'available'),
('b0000000-0000-0000-0000-000000000001', CURRENT_DATE + 1, '11:00', '12:00', 'available'),
('b0000000-0000-0000-0000-000000000001', CURRENT_DATE + 1, '14:00', '15:00', 'available'),
('b0000000-0000-0000-0000-000000000001', CURRENT_DATE + 1, '15:00', '16:00', 'available');

-- Generate slots for ALL 30 providers × 7 days using a DO block
DO $$
DECLARE
  p_id UUID;
  day_offset INT;
  slot_patterns TEXT[][] := ARRAY[
    ARRAY['09:00','10:00'], ARRAY['10:00','11:00'], ARRAY['11:00','12:00'],
    ARRAY['14:00','15:00'], ARRAY['15:00','16:00'], ARRAY['17:00','18:00']
  ];
  slot_idx INT;
  num_slots INT;
BEGIN
  -- Loop through all providers
  FOR p_id IN SELECT id FROM providers LOOP
    -- Loop through 7 days
    FOR day_offset IN 0..6 LOOP
      -- Skip CoolTech tomorrow (already inserted with explicit demo slots above)
      IF p_id = 'b0000000-0000-0000-0000-000000000001'::UUID AND day_offset = 1 THEN
        CONTINUE;
      END IF;

      -- Vary number of slots per provider per day (3-5)
      num_slots := 3 + (floor(random() * 3))::INT;  -- 3, 4, or 5

      FOR slot_idx IN 1..num_slots LOOP
        INSERT INTO availability_slots (provider_id, slot_date, start_time, end_time, status)
        VALUES (
          p_id,
          CURRENT_DATE + day_offset,
          slot_patterns[slot_idx][1]::TIME,
          slot_patterns[slot_idx][2]::TIME,
          'available'
        )
        ON CONFLICT (provider_id, slot_date, start_time, end_time) DO NOTHING;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;


-- ══════════════════════════════════════════════════════════════════
-- VERIFICATION QUERIES (uncomment to test)
-- ══════════════════════════════════════════════════════════════════

-- Check category count:
-- SELECT COUNT(*) AS category_count FROM service_categories;  -- expect 8

-- Check provider count:
-- SELECT COUNT(*) AS provider_count FROM providers;  -- expect 30

-- Check CoolTech stats:
-- SELECT business_name, rating, trust_score, completed_jobs, verified, status
-- FROM providers WHERE id = 'b0000000-0000-0000-0000-000000000001';

-- Check CoolTech tomorrow slots:
-- SELECT slot_date, start_time, end_time, status
-- FROM availability_slots
-- WHERE provider_id = 'b0000000-0000-0000-0000-000000000001'
-- AND slot_date = CURRENT_DATE + 1
-- ORDER BY start_time;

-- Check service count:
-- SELECT COUNT(*) AS service_count FROM provider_services;  -- expect 70

-- Check slot count:
-- SELECT COUNT(*) AS slot_count FROM availability_slots;  -- expect 600+

-- Demo query: AC Technicians in G-13 available tomorrow morning
-- SELECT p.business_name, p.area, p.rating, p.trust_score, p.verified,
--        p.completed_jobs, s.start_time, s.end_time
-- FROM providers p
-- JOIN availability_slots s ON s.provider_id = p.id
-- WHERE p.category_id = 'a0000000-0000-0000-0000-000000000001'
--   AND p.status = 'available'
--   AND s.slot_date = CURRENT_DATE + 1
--   AND s.start_time >= '09:00'
--   AND s.start_time < '12:00'
--   AND s.status = 'available'
-- ORDER BY p.trust_score DESC, p.rating DESC;
-- Expected: CoolTech AC Services at top

-- ══════════════════════════════════════════════════════════════════
-- SEED COMPLETE
-- Categories: 8 | Providers: 30 | Services: 70 | Slots: 600+
-- ══════════════════════════════════════════════════════════════════
