# Phase 9 — Mobile UI Theme System

## Implementation Plan

---

### Objective

Create a premium, Apple-style design system with 18 reusable components that match the reference mockups. Every screen in Ustad G will compose from these components — no ad-hoc styling.

### Updated Color Palette (from reference mockups)

| Token | Hex | Usage |
|-------|-----|-------|
| background | #F8F4EA | App background (warm cream) |
| surface | #FFFFFF | Cards, modals |
| surfaceElevated | #FFFCF4 | Elevated cards, chat bubbles |
| accent | #F6C400 | Yellow highlights, active tabs, badges |
| accentLight | #FFF8E0 | Accent tint backgrounds |
| textPrimary | #111111 | Headings, body text |
| primaryButton | #0B0B0B | CTA buttons |
| border | #E8E1D2 | Card borders, dividers |
| success | #22C55E | Confirmed status |
| error | #EF4444 | Error, cancelled |
| pending | #F59E0B | Pending status |

### Component Inventory (18)

| # | Component | Directory | Purpose |
|---|-----------|-----------|---------|
| 1 | AppScreen | ui/ | Safe area wrapper with background |
| 2 | AppHeader | ui/ | Screen header with title + actions |
| 3 | PrimaryButton | ui/ | Black CTA button |
| 4 | SecondaryButton | ui/ | Outlined secondary button |
| 5 | IconButton | ui/ | Circle icon button |
| 6 | TextInputCard | ui/ | Styled text input in card |
| 7 | SectionHeader | ui/ | Section title with optional "View All" |
| 8 | MetricPill | ui/ | Small stat pill (e.g. "20+ Jobs done") |
| 9 | LoadingState | ui/ | Centered spinner with message |
| 10 | ErrorState | ui/ | Error message + retry button |
| 11 | EmptyState | ui/ | Empty illustration + message |
| 12 | ServiceChip | features/ | Category chip with icon |
| 13 | ProviderCard | features/ | Provider card with rating, distance |
| 14 | TrustScoreBadge | features/ | Yellow trust score indicator |
| 15 | BookingCard | features/ | Booking card with status badge |
| 16 | TimelineItem | features/ | Agent trace timeline step |
| 17 | ActionCard | features/ | Promotional/action card |
| 18 | BottomTabBar | features/ | 4-tab navigation bar |

### Deliverables

| # | File |
|---|------|
| 1 | `src/theme/index.ts` (updated palette) |
| 2 | `src/components/ui/index.ts` (barrel) |
| 3 | `src/components/ui/*.tsx` (10 base components) |
| 4 | `src/components/features/index.ts` (barrel) |
| 5 | `src/components/features/*.tsx` (8 feature components) |
