/**
 * apps/mobile/src/store/index.ts
 * 
 * Global state management using Zustand (recommended) or React Context.
 * 
 * Planned stores:
 *   authStore         — Auth state (user, session, loading)
 *   bookingStore      — Active booking flow state
 *   chatStore         — Chat messages and session
 *   serviceRequestStore — Current service request state through AI workflow
 * 
 * Rules:
 *   - Keep stores focused and small.
 *   - Use selectors to prevent unnecessary re-renders.
 *   - Persist only necessary data (auth session, cached categories).
 */

// TODO: Export stores from here
