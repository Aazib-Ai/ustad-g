/**
 * packages/shared/types/index.ts
 *
 * Shared TypeScript types used across mobile app, Edge Functions, and AI packages.
 * Single source of truth for data models.
 *
 * ⚠️  These types MUST match the database schema in:
 *     apps/supabase/migrations/001_create_tables.sql
 *
 * Column type mapping:
 *   uuid           → string
 *   text           → string
 *   integer        → number
 *   numeric        → number
 *   double precision → number
 *   boolean        → boolean
 *   jsonb          → Record<string, unknown>
 *   timestamptz    → string (ISO 8601)
 *   date           → string (YYYY-MM-DD)
 *   time           → string (HH:MM:SS)
 */

// ─── Database Models ─────────────────────────────────────────────

/**
 * User profile linked to Supabase Auth (auth.users).
 * Table: profiles
 */
export interface Profile {
  id: string;           // uuid PK → auth.users(id)
  full_name: string;
  phone?: string;
  role: 'customer' | 'provider' | 'admin';
  city?: string;
  area?: string;
  latitude?: number;
  longitude?: number;
  avatar_url?: string;
  saved_locations?: SavedLocationItem[];
  is_blocked?: boolean;
  created_at: string;   // timestamptz
  updated_at: string;   // timestamptz (auto-updated via trigger)
}

/** A single saved location entry (stored as JSONB array in profiles) */
export interface SavedLocationItem {
  id: string;
  label: string;        // e.g. "Home", "Work", "Gym"
  address: string;      // human-readable area/address
  icon: string;         // Feather icon name
  isDefault?: boolean;
  latitude?: number;
  longitude?: number;
}

/**
 * Predefined service types (AC tech, plumber, etc.).
 * Table: service_categories
 */
export interface ServiceCategory {
  id: string;           // uuid PK
  name: string;
  slug: string;         // UNIQUE
  icon?: string;
  is_active: boolean;   // default true
  created_at: string;
}

/**
 * Service provider profile with location, rating, and trust score.
 * Table: providers
 */
export interface Provider {
  id: string;                   // uuid PK
  user_id?: string;             // → profiles(id), nullable
  business_name: string;
  category_id: string;          // → service_categories(id)
  city: string;                 // default 'Lahore'
  area: string;
  address?: string;
  latitude?: number;            // double precision
  longitude?: number;           // double precision
  rating: number;               // numeric(3,2), 0-5
  completed_jobs: number;       // int, >= 0
  verified: boolean;            // default false
  response_time_minutes?: number; // int, > 0
  price_min?: number;           // int, >= 0
  price_max?: number;           // int, >= 0
  status: 'available' | 'busy' | 'offline';  // default 'available'
  trust_score: number;          // int, 0-100
  profile_image_url?: string;
  created_at: string;
  updated_at: string;           // auto-updated via trigger
}

/**
 * Specific services offered by a provider.
 * Table: provider_services
 */
export interface ProviderService {
  id: string;           // uuid PK
  provider_id: string;  // → providers(id) CASCADE
  service_name: string;
  description?: string;
  base_price: number;   // int, >= 0
  created_at: string;
}

/**
 * Time slot for a provider on a specific date.
 * Table: availability_slots
 */
export interface AvailabilitySlot {
  id: string;                        // uuid PK
  provider_id: string;               // → providers(id) CASCADE
  slot_date: string;                 // date (YYYY-MM-DD)
  start_time: string;                // time (HH:MM:SS)
  end_time: string;                  // time (HH:MM:SS)
  status: 'available' | 'reserved' | 'booked' | 'cancelled' | 'unavailable';  // default 'available'
  booking_source?: 'app' | 'manual' | 'offline';  // how the slot was booked
  booked_by_user_id?: string;        // user ID if booked via app
  manual_customer_name?: string;     // customer name for manual/offline bookings
  manual_customer_phone?: string;    // customer phone for manual/offline bookings
  notes?: string;                    // reason or notes (especially for manual bookings)
  created_at: string;
  updated_at?: string;               // auto-updated via trigger
}

/**
 * Core booking record — represents a confirmed service request.
 * Table: bookings
 */
export interface Booking {
  id: string;                   // uuid PK
  booking_code: string;         // UNIQUE, format: UG-YYYY-XXXXXX
  customer_id: string;          // → profiles(id)
  provider_id: string;          // → providers(id)
  slot_id?: string;             // → availability_slots(id), links booking to specific slot
  service_category: string;
  user_request?: string;
  location_text?: string;
  latitude?: number;
  longitude?: number;
  booking_date: string;         // date (YYYY-MM-DD)
  start_time: string;           // time (HH:MM:SS)
  end_time?: string;            // time (HH:MM:SS)
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  booking_source?: 'app' | 'manual' | 'offline';  // how the booking was created
  confirmation_message?: string;
  created_at: string;
  updated_at: string;           // auto-updated via trigger
}

/**
 * Scheduled reminder for an upcoming booking.
 * Table: reminders
 */
export interface Reminder {
  id: string;           // uuid PK
  booking_id: string;   // → bookings(id) CASCADE
  reminder_time: string; // timestamptz
  channel: string;      // default 'in_app'
  status: 'scheduled' | 'sent' | 'failed';
  message?: string;
  created_at: string;
}

/**
 * Post-booking follow-up record.
 * Table: follow_ups
 */
export interface FollowUp {
  id: string;             // uuid PK
  booking_id: string;     // → bookings(id) CASCADE
  follow_up_time: string; // timestamptz
  status: 'pending' | 'completed' | 'failed';
  message?: string;
  created_at: string;
}

/**
 * AI agent decision audit trail.
 * One row per LangGraph node execution.
 * Table: agent_traces
 */
export interface AgentTrace {
  id: string;               // uuid PK
  session_id: string;       // NOT NULL
  booking_id?: string;      // → bookings(id), nullable
  user_id: string;          // → profiles(id)
  agent_name: string;
  node_name: string;
  action: string;
  input: Record<string, unknown>;   // jsonb
  output: Record<string, unknown>;  // jsonb
  decision_reason?: string;
  tool_used?: string;
  status: string;           // default 'success'
  created_at: string;
}

/**
 * Customer review for a completed booking.
 * One review per booking (booking_id UNIQUE).
 * Table: reviews
 */
export interface Review {
  id: string;           // uuid PK
  booking_id: string;   // UNIQUE → bookings(id) CASCADE
  customer_id: string;  // → profiles(id) CASCADE
  provider_id: string;  // → providers(id) CASCADE
  rating: number;       // int, 1-5
  comment?: string;
  created_at: string;
}

// ─── API Types ───────────────────────────────────────────────────

/**
 * Input for the orchestrate-service-request Edge Function.
 */
export interface ServiceRequestInput {
  /** Natural language input (max 500 chars) */
  rawInput: string;
  /** Session ID for trace grouping */
  sessionId?: string;
  /** User's current location (optional) */
  location?: { lat: number; lng: number };
}

/**
 * Response from the orchestrate-service-request Edge Function.
 */
export interface ServiceRequestResponse {
  status: 'completed' | 'clarification_needed' | 'failed';
  providers?: RankedProvider[];
  booking?: Booking;
  clarificationQuestion?: string;
  traces?: AgentTrace[];
  error?: string;
}

/**
 * Provider enriched with ranking data from the ranking node.
 */
export interface RankedProvider extends Provider {
  /** Distance from user's location in kilometers */
  distance_km: number;
  /** Deterministic final score (0-100) from ranking formula */
  final_score: number;
  /** LLM-generated explanation of why this provider was recommended */
  ranking_reason: string;
  /** Available slots for the requested date/time */
  available_slots: AvailabilitySlot[];
  /** Services offered by this provider */
  services: ProviderService[];
}
