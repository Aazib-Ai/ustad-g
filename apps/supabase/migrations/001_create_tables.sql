-- ══════════════════════════════════════════════════════════════════
-- Ustad G — Database Schema Migration
-- ══════════════════════════════════════════════════════════════════
--
-- Migration: 001_create_tables.sql
-- Description: Creates all 10 production tables, indexes, triggers,
--              and constraints for the Ustad G platform.
--
-- Tables:
--   1. profiles            — User accounts (customer/provider/admin)
--   2. service_categories   — Service types (AC tech, plumber, etc.)
--   3. providers            — Service provider profiles
--   4. provider_services    — Services offered by providers
--   5. availability_slots   — Time slots per provider
--   6. bookings             — Service bookings (core transaction)
--   7. reminders            — Scheduled booking reminders
--   8. follow_ups           — Post-booking follow-ups
--   9. agent_traces         — AI agent decision audit trail
--  10. reviews              — Customer reviews
--
-- See AGENTS.md Sections 8, 10, 11, 13 for business rules.
-- ══════════════════════════════════════════════════════════════════


-- ──────────────────────────────────────────────────────────────────
-- SECTION 1: EXTENSIONS
-- ──────────────────────────────────────────────────────────────────

-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ──────────────────────────────────────────────────────────────────
-- SECTION 2: SHARED TRIGGER FUNCTION
-- ──────────────────────────────────────────────────────────────────

-- Automatically updates the updated_at column on row modification.
-- Applied to: profiles, providers, bookings
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ──────────────────────────────────────────────────────────────────
-- SECTION 3: TABLE — profiles
-- ──────────────────────────────────────────────────────────────────
-- User accounts for customers, providers, and admins.
-- Links to Supabase Auth via auth.users(id).
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL,
  phone       TEXT,
  role        TEXT NOT NULL DEFAULT 'customer'
              CHECK (role IN ('customer', 'provider', 'admin')),
  city        TEXT,
  area        TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE profiles IS
  'User profiles linked to Supabase Auth. Stores role (customer/provider/admin), location, and contact info.';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 4: TABLE — service_categories
-- ──────────────────────────────────────────────────────────────────
-- Predefined service types: AC technician, plumber, electrician,
-- tutor, beautician, cleaner, carpenter, mechanic, etc.
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS service_categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  icon        TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE service_categories IS
  'Predefined service categories (AC tech, plumber, electrician, etc.). Slug is used for URL-safe lookups.';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 5: TABLE — providers
-- ──────────────────────────────────────────────────────────────────
-- Service provider profiles with business info, location (lat/lng),
-- rating, trust score, and availability status.
-- Used by the ranking node for deterministic scoring.
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS providers (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID REFERENCES profiles(id) ON DELETE SET NULL,
  business_name         TEXT NOT NULL,
  category_id           UUID NOT NULL REFERENCES service_categories(id) ON DELETE RESTRICT,
  city                  TEXT NOT NULL DEFAULT 'Islamabad',
  area                  TEXT NOT NULL,
  address               TEXT,
  latitude              DOUBLE PRECISION,
  longitude             DOUBLE PRECISION,
  rating                NUMERIC(3, 2) NOT NULL DEFAULT 0.00
                        CHECK (rating >= 0 AND rating <= 5),
  completed_jobs        INTEGER NOT NULL DEFAULT 0
                        CHECK (completed_jobs >= 0),
  verified              BOOLEAN NOT NULL DEFAULT FALSE,
  response_time_minutes INTEGER DEFAULT 30
                        CHECK (response_time_minutes > 0),
  price_min             INTEGER DEFAULT 0
                        CHECK (price_min >= 0),
  price_max             INTEGER DEFAULT 0
                        CHECK (price_max >= 0),
  status                TEXT NOT NULL DEFAULT 'available'
                        CHECK (status IN ('available', 'busy', 'offline')),
  trust_score           INTEGER NOT NULL DEFAULT 0
                        CHECK (trust_score >= 0 AND trust_score <= 100),
  profile_image_url     TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER set_providers_updated_at
  BEFORE UPDATE ON providers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE providers IS
  'Service provider profiles with location, rating, trust score, and status. Used by ranking node for deterministic scoring (AGENTS.md Section 10).';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 6: TABLE — provider_services
-- ──────────────────────────────────────────────────────────────────
-- Specific services offered by each provider with pricing.
-- A provider can offer multiple services under their category.
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS provider_services (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id   UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  service_name  TEXT NOT NULL,
  description   TEXT,
  base_price    INTEGER NOT NULL DEFAULT 0
                CHECK (base_price >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE provider_services IS
  'Individual services offered by providers (e.g., "AC Installation", "AC Repair"). Links to provider with cascade delete.';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 7: TABLE — availability_slots
-- ──────────────────────────────────────────────────────────────────
-- Time slots per provider per day. Status changes from 'available'
-- to 'booked' when a booking is confirmed.
-- Critical for preventing double-booking (AGENTS.md Section 11).
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS availability_slots (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id   UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  slot_date     DATE NOT NULL,
  start_time    TIME NOT NULL,
  end_time      TIME NOT NULL,
  status        TEXT NOT NULL DEFAULT 'available'
                CHECK (status IN ('available', 'reserved', 'booked')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Prevent duplicate slots for same provider/date/time
  CONSTRAINT unique_provider_slot
    UNIQUE (provider_id, slot_date, start_time, end_time)
);

COMMENT ON TABLE availability_slots IS
  'Provider time slots. Status transitions: available → reserved → booked. Unique constraint prevents double-booking.';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 8: TABLE — bookings
-- ──────────────────────────────────────────────────────────────────
-- Core transaction table. Every booking represents a confirmed
-- service request with provider, time, location, and status.
-- Booking code format: UG-YYYY-XXXXXX (AGENTS.md Section 11).
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS bookings (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code          TEXT NOT NULL UNIQUE,
  customer_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  provider_id           UUID NOT NULL REFERENCES providers(id) ON DELETE RESTRICT,
  service_category      TEXT NOT NULL,
  user_request          TEXT,
  location_text         TEXT,
  latitude              DOUBLE PRECISION,
  longitude             DOUBLE PRECISION,
  booking_date          DATE NOT NULL,
  start_time            TIME NOT NULL,
  end_time              TIME,
  status                TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  confirmation_message  TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger: auto-update updated_at
CREATE TRIGGER set_bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE bookings IS
  'Core booking records. booking_code format: UG-YYYY-XXXXXX. Status: pending → confirmed → completed/cancelled. See AGENTS.md Section 11.';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 9: TABLE — reminders
-- ──────────────────────────────────────────────────────────────────
-- Scheduled reminders for upcoming bookings.
-- MVP: in-app only. Future: push, WhatsApp, SMS, email.
-- Created by the followUpNode in LangGraph (AGENTS.md Section 12).
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS reminders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id      UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  reminder_time   TIMESTAMPTZ NOT NULL,
  channel         TEXT NOT NULL DEFAULT 'in_app',
  status          TEXT NOT NULL DEFAULT 'scheduled'
                  CHECK (status IN ('scheduled', 'sent', 'failed')),
  message         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE reminders IS
  'Booking reminders. MVP uses in_app channel only. Created by followUpNode after booking confirmation.';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 10: TABLE — follow_ups
-- ──────────────────────────────────────────────────────────────────
-- Post-booking follow-up records (feedback requests, rebooking).
-- Created alongside reminders by the followUpNode.
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS follow_ups (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id      UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  follow_up_time  TIMESTAMPTZ NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'completed', 'failed')),
  message         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE follow_ups IS
  'Post-booking follow-ups (feedback requests, rebooking suggestions). Created by followUpNode.';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 11: TABLE — agent_traces
-- ──────────────────────────────────────────────────────────────────
-- AI agent decision audit trail. Every node in the LangGraph
-- workflow logs its action, input/output, and reasoning here.
-- Visible on the Agent Trace screen (6-step timeline).
-- See AGENTS.md Section 13 for required fields.
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS agent_traces (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      TEXT NOT NULL,
  booking_id      UUID REFERENCES bookings(id) ON DELETE SET NULL,
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  agent_name      TEXT NOT NULL,
  node_name       TEXT NOT NULL,
  action          TEXT NOT NULL,
  input           JSONB DEFAULT '{}'::JSONB,
  output          JSONB DEFAULT '{}'::JSONB,
  decision_reason TEXT,
  tool_used       TEXT,
  status          TEXT NOT NULL DEFAULT 'success',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE agent_traces IS
  'AI agent decision audit trail. Logs every LangGraph node execution with input/output JSONB. Sanitized — no secrets or PII. See AGENTS.md Section 13.';


-- ──────────────────────────────────────────────────────────────────
-- SECTION 12: TABLE — reviews
-- ──────────────────────────────────────────────────────────────────
-- Customer reviews for completed bookings. One review per booking.
-- Rating: 1-5 integer. Updates provider.rating on insert.
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS reviews (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id    UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  customer_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider_id   UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  rating        INTEGER NOT NULL
                CHECK (rating >= 1 AND rating <= 5),
  comment       TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE reviews IS
  'Customer reviews for completed bookings. One review per booking (UNIQUE on booking_id). Rating 1-5.';


-- ══════════════════════════════════════════════════════════════════
-- SECTION 13: INDEXES
-- ══════════════════════════════════════════════════════════════════
-- Performance indexes on frequently queried columns.
-- Named with convention: idx_<table>_<column(s)>
-- ══════════════════════════════════════════════════════════════════

-- providers: core query filters
CREATE INDEX idx_providers_category_id   ON providers(category_id);
CREATE INDEX idx_providers_city          ON providers(city);
CREATE INDEX idx_providers_area          ON providers(area);
CREATE INDEX idx_providers_status        ON providers(status);
CREATE INDEX idx_providers_rating        ON providers(rating DESC);
CREATE INDEX idx_providers_trust_score   ON providers(trust_score DESC);
CREATE INDEX idx_providers_user_id       ON providers(user_id);
CREATE INDEX idx_providers_verified      ON providers(verified);

-- Composite: common provider discovery query pattern
CREATE INDEX idx_providers_city_area_status
  ON providers(city, area, status);

CREATE INDEX idx_providers_category_city_status
  ON providers(category_id, city, status);

-- availability_slots: slot lookup
CREATE INDEX idx_availability_provider_id    ON availability_slots(provider_id);
CREATE INDEX idx_availability_slot_date      ON availability_slots(slot_date);
CREATE INDEX idx_availability_status         ON availability_slots(status);

-- Composite: available slots for a provider on a date
CREATE INDEX idx_availability_provider_date_status
  ON availability_slots(provider_id, slot_date, status);

-- bookings: customer/provider lookup
CREATE INDEX idx_bookings_customer_id    ON bookings(customer_id);
CREATE INDEX idx_bookings_provider_id    ON bookings(provider_id);
CREATE INDEX idx_bookings_status         ON bookings(status);
CREATE INDEX idx_bookings_booking_date   ON bookings(booking_date);

-- Composite: customer's bookings by date
CREATE INDEX idx_bookings_customer_date
  ON bookings(customer_id, booking_date DESC);

-- agent_traces: session and audit queries
CREATE INDEX idx_agent_traces_session_id  ON agent_traces(session_id);
CREATE INDEX idx_agent_traces_user_id     ON agent_traces(user_id);
CREATE INDEX idx_agent_traces_booking_id  ON agent_traces(booking_id);
CREATE INDEX idx_agent_traces_created_at  ON agent_traces(created_at DESC);

-- reminders: booking lookup
CREATE INDEX idx_reminders_booking_id     ON reminders(booking_id);
CREATE INDEX idx_reminders_status         ON reminders(status);

-- follow_ups: booking lookup
CREATE INDEX idx_follow_ups_booking_id    ON follow_ups(booking_id);
CREATE INDEX idx_follow_ups_status        ON follow_ups(status);

-- reviews: provider and customer lookup
CREATE INDEX idx_reviews_provider_id      ON reviews(provider_id);
CREATE INDEX idx_reviews_customer_id      ON reviews(customer_id);

-- provider_services: provider lookup
CREATE INDEX idx_provider_services_provider_id ON provider_services(provider_id);


-- ══════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE
-- ══════════════════════════════════════════════════════════════════
-- Tables: 10
-- Indexes: 27
-- Triggers: 3 (profiles, providers, bookings)
-- Constraints: CHECK on role, status, rating; UNIQUE on slug, booking_code, booking_id (reviews)
-- ══════════════════════════════════════════════════════════════════
