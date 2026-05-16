# Phase 8 — Supabase Client Setup in React Native

## Implementation Plan

---

### Objective

Set up the Supabase client in the React Native Expo mobile app with secure session persistence, typed auth helpers, a global auth store, and 4 foundational auth screens. Zero server secrets in mobile code.

---

### Architecture

```
src/lib/supabase.ts      ← Supabase client (AsyncStorage + auto-refresh)
src/lib/env.ts            ← Already exists (Phase 4)
src/services/auth.ts      ← Auth helper functions (signUp, signIn, etc.)
src/services/profile.ts   ← Profile CRUD helpers
src/store/authStore.ts    ← Zustand auth state management
src/theme/index.ts        ← Design tokens (AGENTS.md Section 15)
src/screens/LoginScreen.tsx
src/screens/SignupScreen.tsx
src/screens/RoleSelectionScreen.tsx
src/screens/ProfileSetupScreen.tsx
```

### Key Decisions

| Decision | Rationale |
|----------|-----------|
| **AsyncStorage** for sessions | Expo-compatible, persists across app restarts |
| **Zustand** for auth state | Lightweight, no boilerplate, works with React Native |
| **Service layer pattern** | Screens stay thin; business logic in `services/` |
| **Typed helpers** | Every function returns `{ data, error }` pattern |
| **No service role key** | All calls use anon key + RLS |

### Deliverables

| # | File | Purpose |
|---|------|---------|
| 1 | `src/lib/supabase.ts` | Client initialization |
| 2 | `src/services/auth.ts` | Auth helpers |
| 3 | `src/services/profile.ts` | Profile CRUD |
| 4 | `src/store/authStore.ts` | Auth state store |
| 5 | `src/theme/index.ts` | Design tokens |
| 6 | `src/screens/LoginScreen.tsx` | Login screen |
| 7 | `src/screens/SignupScreen.tsx` | Signup screen |
| 8 | `src/screens/RoleSelectionScreen.tsx` | Role selection |
| 9 | `src/screens/ProfileSetupScreen.tsx` | Profile setup |

### Validation

- [ ] Supabase client uses only EXPO_PUBLIC_* vars
- [ ] Sessions persist via AsyncStorage
- [ ] Auth state listener fires on login/logout
- [ ] All helpers return typed { data, error }
- [ ] Screens follow AGENTS.md UI rules
- [ ] Zero service role key references
- [ ] Loading states on all async operations
- [ ] Error messages shown to user (not raw errors)
