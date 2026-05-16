/**
 * packages/shared/validation/index.ts
 * 
 * Shared input validation functions.
 * Used in both mobile app (basic) and Edge Functions (full).
 * 
 * Rules (from AGENTS.md Section 14):
 *   - NL input: max 500 chars
 *   - Names: max 100 chars
 *   - Phone: validated format
 *   - Location text: max 200 chars
 *   - Rating: integer 1-5
 *   - Booking code: UG-YYYY-XXXXXX format
 *   - Reject injection patterns
 */

// TODO: Implement validation functions:
//   validateNLInput(input: string): { valid: boolean; error?: string }
//   validateName(name: string): { valid: boolean; error?: string }
//   validatePhone(phone: string): { valid: boolean; error?: string }
//   validateLocation(text: string): { valid: boolean; error?: string }
//   validateRating(rating: number): { valid: boolean; error?: string }
//   validateBookingCode(code: string): { valid: boolean; error?: string }
//   sanitizeInput(input: string): string
