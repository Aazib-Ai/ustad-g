-- ══════════════════════════════════════════════════════════════════
-- Ustad G — Seed Data (Part 1: Categories + Providers)
-- ══════════════════════════════════════════════════════════════════
-- Run AFTER migrations 001 and 002.
-- Uses fixed UUIDs for referential integrity within seed.
-- ══════════════════════════════════════════════════════════════════

-- Clean existing seed data (safe for dev only)
TRUNCATE provider_services, availability_slots, bookings, reminders,
         follow_ups, agent_traces, reviews CASCADE;
DELETE FROM providers;
DELETE FROM service_categories;

-- ──────────────────────────────────────────────────────────────────
-- SERVICE CATEGORIES (8)
-- ──────────────────────────────────────────────────────────────────

INSERT INTO service_categories (id, name, slug, icon, is_active) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'AC Technician',  'ac-technician',  '❄️', true),
  ('a0000000-0000-0000-0000-000000000002', 'Electrician',    'electrician',    '⚡', true),
  ('a0000000-0000-0000-0000-000000000003', 'Plumber',        'plumber',        '🔧', true),
  ('a0000000-0000-0000-0000-000000000004', 'Tutor',          'tutor',          '📚', true),
  ('a0000000-0000-0000-0000-000000000005', 'Beautician',     'beautician',     '💅', true),
  ('a0000000-0000-0000-0000-000000000006', 'Cleaner',        'cleaner',        '🧹', true),
  ('a0000000-0000-0000-0000-000000000007', 'Carpenter',      'carpenter',      '🪚', true),
  ('a0000000-0000-0000-0000-000000000008', 'Mechanic',       'mechanic',       '🔩', true);

-- ──────────────────────────────────────────────────────────────────
-- PROVIDERS (30) — Real Islamabad coordinates
-- ──────────────────────────────────────────────────────────────────
-- Category references:
--   AC Tech = a0..01, Electrician = a0..02, Plumber = a0..03
--   Tutor = a0..04, Beautician = a0..05, Cleaner = a0..06
--   Carpenter = a0..07, Mechanic = a0..08
-- ──────────────────────────────────────────────────────────────────

INSERT INTO providers (id, business_name, category_id, city, area, address, latitude, longitude, rating, completed_jobs, verified, response_time_minutes, price_min, price_max, status, trust_score) VALUES

-- ═══ AC TECHNICIAN (4 providers) ═══

-- ★ DEMO PROVIDER — Must rank #1 for "AC technician in Gulberg tomorrow morning"
('b0000000-0000-0000-0000-000000000001',
 'Lahore AC Masters',
 'a0000000-0000-0000-0000-000000000001',
 'Lahore', 'Gulberg', 'House 42, Block B3, Gulberg III, Lahore',
 31.5204, 74.3587, 4.90, 120, true, 15, 1500, 5000, 'available', 98),

('b0000000-0000-0000-0000-000000000002',
 'Frosty Cool AC Experts',
 'a0000000-0000-0000-0000-000000000001',
 'Lahore', 'DHA Phase 5', 'Shop 8, Sector C, DHA Phase 5, Lahore',
 31.4690, 74.4050, 4.50, 85, true, 25, 2000, 6000, 'available', 82),

('b0000000-0000-0000-0000-000000000003',
 'Arctic Breeze Cooling',
 'a0000000-0000-0000-0000-000000000001',
 'Lahore', 'Johar Town', 'Plaza 12, Block G, Johar Town, Lahore',
 31.4697, 74.2728, 4.20, 55, false, 30, 1800, 5500, 'available', 68),

('b0000000-0000-0000-0000-000000000004',
 'CoolAir Solutions',
 'a0000000-0000-0000-0000-000000000001',
 'Lahore', 'Bahria Town', 'Sector C, Commercial Area, Bahria Town, Lahore',
 31.3680, 74.1890, 4.30, 42, true, 40, 2500, 7000, 'available', 71),

-- ═══ ELECTRICIAN (4 providers) ═══

('b0000000-0000-0000-0000-000000000005',
 'PowerFix Electricals',
 'a0000000-0000-0000-0000-000000000002',
 'Lahore', 'Model Town', 'House 15, Block M, Model Town, Lahore',
 31.4820, 74.3210, 4.70, 95, true, 20, 1000, 4000, 'available', 88),

('b0000000-0000-0000-0000-000000000006',
 'BrightWire Electric',
 'a0000000-0000-0000-0000-000000000002',
 'Lahore', 'Iqbal Town', 'Shop 3, Moon Market, Iqbal Town, Lahore',
 31.5120, 74.2880, 4.40, 72, true, 25, 800, 3500, 'available', 79),

('b0000000-0000-0000-0000-000000000007',
 'VoltMaster Services',
 'a0000000-0000-0000-0000-000000000002',
 'Lahore', 'Samanabad', 'Office 205, Main Road, Samanabad, Lahore',
 31.5310, 74.2980, 4.10, 38, false, 35, 1200, 5000, 'available', 62),

('b0000000-0000-0000-0000-000000000008',
 'SparkPro Electrical',
 'a0000000-0000-0000-0000-000000000002',
 'Lahore', 'WAPDA Town', 'House 8, Block F, WAPDA Town, Lahore',
 31.4320, 74.2620, 4.60, 68, true, 20, 900, 3000, 'available', 85),

-- ═══ PLUMBER (4 providers) ═══

('b0000000-0000-0000-0000-000000000009',
 'AquaFix Plumbing',
 'a0000000-0000-0000-0000-000000000003',
 'Lahore', 'Gulberg', 'House 78, Block K, Gulberg II, Lahore',
 31.5250, 74.3480, 4.60, 88, true, 20, 800, 3000, 'available', 84),

('b0000000-0000-0000-0000-000000000010',
 'FlowRight Plumbers',
 'a0000000-0000-0000-0000-000000000003',
 'Lahore', 'Johar Town', 'Shop 5, Block R1, Johar Town, Lahore',
 31.4590, 74.2820, 4.30, 52, true, 30, 1000, 4000, 'available', 73),

('b0000000-0000-0000-0000-000000000011',
 'PipeMaster Solutions',
 'a0000000-0000-0000-0000-000000000003',
 'Lahore', 'Cavalry Ground', 'Street 15, Cavalry Ground, Lahore',
 31.5050, 74.3780, 4.00, 35, false, 40, 1200, 4500, 'available', 58),

('b0000000-0000-0000-0000-000000000012',
 'DrainPro Services',
 'a0000000-0000-0000-0000-000000000003',
 'Lahore', 'Iqbal Town', 'House 22, Clifton Block, Iqbal Town, Lahore',
 31.5090, 74.2920, 4.50, 65, true, 25, 900, 3500, 'available', 80),

-- ═══ TUTOR (4 providers) ═══

('b0000000-0000-0000-0000-000000000013',
 'BrightMinds Academy',
 'a0000000-0000-0000-0000-000000000004',
 'Lahore', 'DHA Phase 5', 'House 31, Sector G, DHA Phase 5, Lahore',
 31.4720, 74.4120, 4.80, 110, true, 10, 2000, 5000, 'available', 92),

('b0000000-0000-0000-0000-000000000014',
 'EduPro Tutoring',
 'a0000000-0000-0000-0000-000000000004',
 'Lahore', 'Model Town', 'Apartment 4B, Model Town Link Road, Lahore',
 31.4750, 74.3120, 4.50, 78, true, 15, 1500, 4000, 'available', 83),

('b0000000-0000-0000-0000-000000000015',
 'LearnSmart Tutors',
 'a0000000-0000-0000-0000-000000000004',
 'Lahore', 'WAPDA Town', 'House 55, Block H1, WAPDA Town, Lahore',
 31.4280, 74.2710, 4.20, 45, false, 20, 1000, 3000, 'available', 65),

('b0000000-0000-0000-0000-000000000016',
 'KnowledgeHub Academy',
 'a0000000-0000-0000-0000-000000000004',
 'Lahore', 'Gulberg', 'House 19, Block K, Gulberg III, Lahore',
 31.5150, 74.3510, 4.40, 58, true, 15, 1800, 4500, 'available', 76),

-- ═══ BEAUTICIAN (4 providers) ═══

('b0000000-0000-0000-0000-000000000017',
 'GlowUp Beauty Studio',
 'a0000000-0000-0000-0000-000000000005',
 'Lahore', 'Johar Town', 'Shop 18, Block M, Johar Town, Lahore',
 31.4610, 74.2980, 4.70, 92, true, 15, 2000, 8000, 'available', 89),

('b0000000-0000-0000-0000-000000000018',
 'Radiance Beauty Parlor',
 'a0000000-0000-0000-0000-000000000005',
 'Lahore', 'Gulberg', 'Suite 12, MM Alam Road, Gulberg, Lahore',
 31.5180, 74.3580, 4.40, 65, true, 20, 2500, 10000, 'available', 78),

('b0000000-0000-0000-0000-000000000019',
 'Silk & Shine Salon',
 'a0000000-0000-0000-0000-000000000005',
 'Lahore', 'Cavalry Ground', 'Commercial Area, Cavalry Ground, Lahore',
 31.5030, 74.3720, 4.30, 48, false, 30, 1800, 6000, 'available', 69),

('b0000000-0000-0000-0000-000000000020',
 'Elegance Beauty Bar',
 'a0000000-0000-0000-0000-000000000005',
 'Lahore', 'Bahria Town', 'Sector C, Civic Center, Bahria Town, Lahore',
 31.3710, 74.1920, 4.50, 55, true, 25, 2200, 7000, 'available', 75),

-- ═══ CLEANER (3 providers) ═══

('b0000000-0000-0000-0000-000000000021',
 'SparkleClean Services',
 'a0000000-0000-0000-0000-000000000006',
 'Lahore', 'DHA Phase 5', 'House 7, Sector D, DHA Phase 5, Lahore',
 31.4620, 74.4080, 4.50, 70, true, 20, 1500, 5000, 'available', 81),

('b0000000-0000-0000-0000-000000000022',
 'FreshHome Cleaners',
 'a0000000-0000-0000-0000-000000000006',
 'Lahore', 'Model Town', 'House 33, Block B, Model Town, Lahore',
 31.4880, 74.3250, 4.20, 40, false, 35, 1200, 4000, 'available', 63),

('b0000000-0000-0000-0000-000000000023',
 'PureShine Cleaning Co',
 'a0000000-0000-0000-0000-000000000006',
 'Lahore', 'WAPDA Town', 'House 62, Block G, WAPDA Town, Lahore',
 31.4360, 74.2580, 4.60, 82, true, 15, 1000, 3500, 'available', 86),

-- ═══ CARPENTER (3 providers) ═══

('b0000000-0000-0000-0000-000000000024',
 'WoodCraft Masters',
 'a0000000-0000-0000-0000-000000000007',
 'Lahore', 'Iqbal Town', 'Workshop 4, Industrial Area, Iqbal Town, Lahore',
 31.5015, 74.2850, 4.40, 60, true, 25, 2000, 8000, 'available', 77),

('b0000000-0000-0000-0000-000000000025',
 'FineCraft Carpentry',
 'a0000000-0000-0000-0000-000000000007',
 'Lahore', 'Gulberg', 'Workshop near Gulberg Markaz, Lahore',
 31.5215, 74.3520, 4.10, 32, false, 40, 2500, 10000, 'available', 56),

('b0000000-0000-0000-0000-000000000026',
 'TimberTech Furniture',
 'a0000000-0000-0000-0000-000000000007',
 'Lahore', 'Garden Town', 'Main Boulevard, Garden Town, Lahore',
 31.5020, 74.3280, 4.30, 45, true, 30, 1800, 7000, 'available', 72),

-- ═══ MECHANIC (4 providers) ═══

('b0000000-0000-0000-0000-000000000027',
 'AutoFix Garage',
 'a0000000-0000-0000-0000-000000000008',
 'Lahore', 'Iqbal Town', 'Industrial Area, Iqbal Town, Lahore',
 31.5040, 74.2810, 4.60, 98, true, 20, 1500, 8000, 'available', 87),

('b0000000-0000-0000-0000-000000000028',
 'SpeedWrench Motors',
 'a0000000-0000-0000-0000-000000000008',
 'Lahore', 'Cavalry Ground', 'Cavalry Ground Auto Market, Lahore',
 31.5060, 74.3750, 4.30, 55, true, 30, 2000, 10000, 'available', 74),

('b0000000-0000-0000-0000-000000000029',
 'GearUp Auto Services',
 'a0000000-0000-0000-0000-000000000008',
 'Lahore', 'Garden Town', 'Ferozepur Road, Garden Town, Lahore',
 31.4920, 74.3310, 4.30, 38, false, 45, 1200, 6000, 'available', 60),

('b0000000-0000-0000-0000-000000000030',
 'TurboTech Mechanics',
 'a0000000-0000-0000-0000-000000000008',
 'Lahore', 'Bahria Town', 'Sector C, Auto Workshop Area, Bahria Town, Lahore',
 31.3650, 74.1950, 4.40, 62, true, 25, 1800, 7000, 'available', 76);
