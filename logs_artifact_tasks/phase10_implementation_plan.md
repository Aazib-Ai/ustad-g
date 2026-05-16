# Phase 10 — Mobile Navigation

## Implementation Plan

### Architecture: Expo Router (file-based routing)

```
app/
├── _layout.tsx              ← Root: auth guard, font loading, splash
├── index.tsx                ← Entry: redirect based on auth state
├── (auth)/
│   ├── _layout.tsx          ← Auth stack (no header, slide transitions)
│   ├── login.tsx            ← Login screen
│   ├── register.tsx         ← Signup screen
│   ├── role-selection.tsx   ← Role selection (post-signup)
│   └── profile-setup.tsx   ← Profile setup (post-role)
├── (tabs)/
│   ├── _layout.tsx          ← Bottom tab bar (5 tabs)
│   ├── home.tsx             ← Home screen
│   ├── bookings.tsx         ← Bookings list
│   ├── new-request.tsx      ← New service request (center tab)
│   ├── chat.tsx             ← AI Chat screen
│   └── profile.tsx          ← Profile screen
├── provider-matching.tsx    ← Modal: provider matching results
├── provider-detail.tsx      ← Modal: provider detail view
├── booking-confirmation.tsx ← Modal: booking confirmed
├── booking-detail.tsx       ← Modal: booking detail
├── agent-trace.tsx          ← Modal: agent trace timeline
├── voice-agent.tsx          ← Modal: voice agent interface
└── provider-portal.tsx      ← Provider-only portal
```

### Routing Logic

```
App Start → Check Auth State
  ├── No session       → (auth)/login
  ├── Session, no profile → (auth)/role-selection
  ├── Session, no role → (auth)/role-selection
  ├── Session, customer → (tabs)/home
  └── Session, provider → (tabs)/home (with portal access)
```

### Deliverables: 20 files

| File | Purpose |
|------|---------|
| Root `_layout.tsx` | Auth guard + font loading |
| `index.tsx` | Entry redirect |
| Auth group (4 routes) | Login, register, role, profile setup |
| Tabs group (6 files) | Layout + 5 tab screens |
| Modal screens (6) | Provider matching, detail, booking, trace, voice, portal |
| Navigation helpers | Updated routes + types |
| Screen index | Updated barrel export |
