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

-- ★ DEMO PROVIDER — Must rank #1 for "AC technician in G-13 tomorrow morning"
('b0000000-0000-0000-0000-000000000001',
 'CoolTech AC Services',
 'a0000000-0000-0000-0000-000000000001',
 'Islamabad', 'G-13', 'House 42, Street 5, G-13/1, Islamabad',
 33.6312, 72.9715, 4.90, 120, true, 15, 1500, 5000, 'available', 98),

('b0000000-0000-0000-0000-000000000002',
 'Frosty Cool AC Experts',
 'a0000000-0000-0000-0000-000000000001',
 'Islamabad', 'G-11', 'Shop 8, Markaz G-11, Islamabad',
 33.6521, 73.0132, 4.50, 85, true, 25, 2000, 6000, 'available', 82),

('b0000000-0000-0000-0000-000000000003',
 'Arctic Breeze Cooling',
 'a0000000-0000-0000-0000-000000000001',
 'Islamabad', 'F-10', 'Plaza 12, F-10 Markaz, Islamabad',
 33.6935, 73.0198, 4.20, 55, false, 30, 1800, 5500, 'available', 68),

('b0000000-0000-0000-0000-000000000004',
 'CoolAir Solutions',
 'a0000000-0000-0000-0000-000000000001',
 'Islamabad', 'Bahria Town', 'Phase 4, Commercial Area, Bahria Town',
 33.5210, 73.0890, 4.30, 42, true, 40, 2500, 7000, 'available', 71),

-- ═══ ELECTRICIAN (4 providers) ═══

('b0000000-0000-0000-0000-000000000005',
 'PowerFix Electricals',
 'a0000000-0000-0000-0000-000000000002',
 'Islamabad', 'F-11', 'House 15, Street 3, F-11/1, Islamabad',
 33.6815, 73.0412, 4.70, 95, true, 20, 1000, 4000, 'available', 88),

('b0000000-0000-0000-0000-000000000006',
 'BrightWire Electric',
 'a0000000-0000-0000-0000-000000000002',
 'Islamabad', 'I-8', 'Shop 3, I-8 Markaz, Islamabad',
 33.6610, 73.0725, 4.40, 72, true, 25, 800, 3500, 'available', 79),

('b0000000-0000-0000-0000-000000000007',
 'VoltMaster Services',
 'a0000000-0000-0000-0000-000000000002',
 'Islamabad', 'Blue Area', 'Office 205, Blue Area, Islamabad',
 33.7105, 73.0610, 4.10, 38, false, 35, 1200, 5000, 'available', 62),

('b0000000-0000-0000-0000-000000000008',
 'SparkPro Electrical',
 'a0000000-0000-0000-0000-000000000002',
 'Islamabad', 'E-11', 'House 8, E-11/2, Islamabad',
 33.6920, 73.0015, 4.60, 68, true, 20, 900, 3000, 'available', 85),

-- ═══ PLUMBER (4 providers) ═══

('b0000000-0000-0000-0000-000000000009',
 'AquaFix Plumbing',
 'a0000000-0000-0000-0000-000000000003',
 'Islamabad', 'G-13', 'House 78, Street 12, G-13/2, Islamabad',
 33.6295, 72.9680, 4.60, 88, true, 20, 800, 3000, 'available', 84),

('b0000000-0000-0000-0000-000000000010',
 'FlowRight Plumbers',
 'a0000000-0000-0000-0000-000000000003',
 'Islamabad', 'F-10', 'Shop 5, F-10/3 Market, Islamabad',
 33.6910, 73.0225, 4.30, 52, true, 30, 1000, 4000, 'available', 73),

('b0000000-0000-0000-0000-000000000011',
 'PipeMaster Solutions',
 'a0000000-0000-0000-0000-000000000003',
 'Islamabad', 'DHA', 'DHA Phase 2, Street 15, Islamabad',
 33.5620, 73.0580, 4.00, 35, false, 40, 1200, 4500, 'available', 58),

('b0000000-0000-0000-0000-000000000012',
 'DrainPro Services',
 'a0000000-0000-0000-0000-000000000003',
 'Islamabad', 'I-8', 'House 22, I-8/3, Islamabad',
 33.6590, 73.0680, 4.50, 65, true, 25, 900, 3500, 'available', 80),

-- ═══ TUTOR (4 providers) ═══

('b0000000-0000-0000-0000-000000000013',
 'BrightMinds Academy',
 'a0000000-0000-0000-0000-000000000004',
 'Islamabad', 'G-11', 'House 31, G-11/3, Islamabad',
 33.6535, 73.0150, 4.80, 110, true, 10, 2000, 5000, 'available', 92),

('b0000000-0000-0000-0000-000000000014',
 'EduPro Tutoring',
 'a0000000-0000-0000-0000-000000000004',
 'Islamabad', 'F-11', 'Apartment 4B, F-11 Markaz, Islamabad',
 33.6830, 73.0390, 4.50, 78, true, 15, 1500, 4000, 'available', 83),

('b0000000-0000-0000-0000-000000000015',
 'LearnSmart Tutors',
 'a0000000-0000-0000-0000-000000000004',
 'Islamabad', 'E-11', 'House 55, E-11/4, Islamabad',
 33.6905, 73.0040, 4.20, 45, false, 20, 1000, 3000, 'available', 65),

('b0000000-0000-0000-0000-000000000016',
 'KnowledgeHub Academy',
 'a0000000-0000-0000-0000-000000000004',
 'Islamabad', 'G-13', 'House 19, G-13/4, Islamabad',
 33.6280, 72.9740, 4.40, 58, true, 15, 1800, 4500, 'available', 76),

-- ═══ BEAUTICIAN (4 providers) ═══

('b0000000-0000-0000-0000-000000000017',
 'GlowUp Beauty Studio',
 'a0000000-0000-0000-0000-000000000005',
 'Islamabad', 'F-10', 'Shop 18, Centaurus Mall Area, F-10',
 33.6945, 73.0210, 4.70, 92, true, 15, 2000, 8000, 'available', 89),

('b0000000-0000-0000-0000-000000000018',
 'Radiance Beauty Parlor',
 'a0000000-0000-0000-0000-000000000005',
 'Islamabad', 'Blue Area', 'Suite 12, Jinnah Avenue, Blue Area',
 33.7120, 73.0585, 4.40, 65, true, 20, 2500, 10000, 'available', 78),

('b0000000-0000-0000-0000-000000000019',
 'Silk & Shine Salon',
 'a0000000-0000-0000-0000-000000000005',
 'Islamabad', 'DHA', 'DHA Phase 1, Commercial, Islamabad',
 33.5580, 73.0620, 4.30, 48, false, 30, 1800, 6000, 'available', 69),

('b0000000-0000-0000-0000-000000000020',
 'Elegance Beauty Bar',
 'a0000000-0000-0000-0000-000000000005',
 'Islamabad', 'Bahria Town', 'Bahria Town Phase 7, Civic Center',
 33.5190, 73.0920, 4.50, 55, true, 25, 2200, 7000, 'available', 75),

-- ═══ CLEANER (3 providers) ═══

('b0000000-0000-0000-0000-000000000021',
 'SparkleClean Services',
 'a0000000-0000-0000-0000-000000000006',
 'Islamabad', 'G-11', 'House 7, G-11/1, Islamabad',
 33.6510, 73.0120, 4.50, 70, true, 20, 1500, 5000, 'available', 81),

('b0000000-0000-0000-0000-000000000022',
 'FreshHome Cleaners',
 'a0000000-0000-0000-0000-000000000006',
 'Islamabad', 'F-11', 'House 33, F-11/3, Islamabad',
 33.6790, 73.0430, 4.20, 40, false, 35, 1200, 4000, 'available', 63),

('b0000000-0000-0000-0000-000000000023',
 'PureShine Cleaning Co',
 'a0000000-0000-0000-0000-000000000006',
 'Islamabad', 'E-11', 'House 62, E-11/1, Islamabad',
 33.6880, 72.9980, 4.60, 82, true, 15, 1000, 3500, 'available', 86),

-- ═══ CARPENTER (3 providers) ═══

('b0000000-0000-0000-0000-000000000024',
 'WoodCraft Masters',
 'a0000000-0000-0000-0000-000000000007',
 'Islamabad', 'I-8', 'Workshop 4, I-8/1 Industrial, Islamabad',
 33.6625, 73.0750, 4.40, 60, true, 25, 2000, 8000, 'available', 77),

('b0000000-0000-0000-0000-000000000025',
 'FineCraft Carpentry',
 'a0000000-0000-0000-0000-000000000007',
 'Islamabad', 'G-13', 'Workshop near G-13 Markaz, Islamabad',
 33.6330, 72.9730, 4.10, 32, false, 40, 2500, 10000, 'available', 56),

('b0000000-0000-0000-0000-000000000026',
 'TimberTech Furniture',
 'a0000000-0000-0000-0000-000000000007',
 'Islamabad', 'Rawalpindi Saddar', 'Raja Bazaar, Rawalpindi Saddar',
 33.5920, 73.0480, 4.30, 45, true, 30, 1800, 7000, 'available', 72),

-- ═══ MECHANIC (4 providers) ═══

('b0000000-0000-0000-0000-000000000027',
 'AutoFix Garage',
 'a0000000-0000-0000-0000-000000000008',
 'Islamabad', 'I-8', 'I-8 Industrial Area, Islamabad',
 33.6640, 73.0710, 4.60, 98, true, 20, 1500, 8000, 'available', 87),

('b0000000-0000-0000-0000-000000000028',
 'SpeedWrench Motors',
 'a0000000-0000-0000-0000-000000000008',
 'Islamabad', 'DHA', 'DHA Phase 2, Auto Market, Islamabad',
 33.5640, 73.0550, 4.30, 55, true, 30, 2000, 10000, 'available', 74),

('b0000000-0000-0000-0000-000000000029',
 'GearUp Auto Services',
 'a0000000-0000-0000-0000-000000000008',
 'Islamabad', 'Rawalpindi Saddar', 'Murree Road, Rawalpindi Saddar',
 33.5880, 73.0510, 4.10, 38, false, 45, 1200, 6000, 'available', 60),

('b0000000-0000-0000-0000-000000000030',
 'TurboTech Mechanics',
 'a0000000-0000-0000-0000-000000000008',
 'Islamabad', 'Bahria Town', 'Bahria Town Phase 4, Auto Workshop Area',
 33.5230, 73.0870, 4.40, 62, true, 25, 1800, 7000, 'available', 76);
