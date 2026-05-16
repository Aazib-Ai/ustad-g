/**
 * apps/mobile/src/navigation/index.ts
 *
 * Navigation configuration and type-safe route constants.
 *
 * Navigation architecture (Expo Router file-based):
 *   RootStack → index (redirect) | (auth)/* | (tabs)/* | modals
 *
 * Auth Flow:
 *   login → register → role-selection → profile-setup → (tabs)/home
 *
 * Main App:
 *   (tabs)/home | bookings | new-request | chat | profile
 *
 * Modal Stack:
 *   provider-matching | provider-detail | booking-confirmation |
 *   booking-detail | agent-trace | voice-agent | provider-portal
 */

/** Type-safe route constants matching Expo Router file structure */
export const ROUTES = {
  // Entry
  ENTRY: '/',

  // Auth flow
  LOGIN: '/(auth)/login',
  REGISTER: '/(auth)/register',
  ROLE_SELECTION: '/(auth)/role-selection',
  PROFILE_SETUP: '/(auth)/profile-setup',

  // Main tabs
  HOME: '/(tabs)/home',
  BOOKINGS: '/(tabs)/bookings',
  NEW_REQUEST: '/(tabs)/new-request',
  CHAT: '/(tabs)/chat',
  PROFILE: '/(tabs)/profile',

  // Modal screens
  PROVIDER_MATCHING: '/provider-matching',
  PROVIDER_DETAIL: '/provider-detail',
  BOOKING_CONFIRMATION: '/booking-confirmation',
  BOOKING_DETAIL: '/booking-detail',
  AGENT_TRACE: '/agent-trace',
  VOICE_AGENT: '/voice-agent',
  PROVIDER_PORTAL: '/provider-portal',
} as const;

/** All possible route values */
export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

/** Tab identifiers for bottom navigation */
export type TabName = 'home' | 'bookings' | 'new-request' | 'chat' | 'profile';
