# Phase 3 — Generate Full Project Structure

## Implementation Plan

---

### Objective

Create the complete directory structure and placeholder files for Ustad G, establishing every folder and file that future phases will implement. The structure must reflect the monorepo architecture defined in AGENTS.md and IMPLEMENTATION_PLAN.md — covering the mobile app, Supabase backend, AI packages, shared packages, and documentation.

### Why This Matters

A well-defined project structure prevents:
- Developers creating files in wrong locations
- Duplicated code across modules
- Missing layers (e.g., forgetting validation or trace logging)
- Confusion about where new features belong

Every placeholder file acts as a **blueprint** — documenting its purpose, planned contents, and cross-references to the governing rules.

---

### Scope

#### Layer 1: Mobile App (`apps/mobile/src/`)

| Directory | Files | Purpose |
|-----------|-------|---------|
| `app/` | 10 files | Expo Router screens — root layout, splash, auth group (3), tabs group (5) |
| `screens/` | 8 files | Stack screens — onboarding, request summary, provider matching, provider detail, booking confirmation, booking detail, agent trace, barrel export |
| `components/ui/` | 1 file | Base UI component barrel (AppScreen, PrimaryButton, Card, etc.) |
| `components/features/` | 1 file | Feature component barrel (ProviderCard, BookingCard, ChatBubble, etc.) |
| `navigation/` | 1 file | Route constants and type-safe navigation helpers |
| `hooks/` | 1 file | Custom hooks barrel (useAuth, useBookings, useProviders, etc.) |
| `services/` | 1 file | API service layer barrel (auth, booking, agent, trace services) |
| `lib/` | 1 file | Supabase client initialization |
| `store/` | 1 file | Zustand state stores barrel |
| `theme/` | 1 file | **Real values** — design tokens from design.md (colors, typography, spacing, radii, shadows) |
| `types/` | 1 file | TypeScript types barrel |
| `utils/` | 1 file | Utility functions barrel |
| `constants/` | 1 file | **Real values** — app constants, service categories, booking statuses |
| `assets/` | 1 file | README documenting asset directory structure |

#### Layer 2: Supabase Backend (`apps/supabase/`)

| Directory | Files | Purpose |
|-----------|-------|---------|
| `functions/orchestrate-service-request/` | 1 file | Main Edge Function — runs LangGraph pipeline |
| `functions/google-maps/` | 1 file | Server-side Google Maps API proxy |
| `functions/booking-actions/` | 1 file | Booking CRUD with server-side validation |
| `functions/notifications/` | 1 file | Reminder and follow-up scheduling |
| `migrations/` | 1 file | Initial schema migration (001_create_tables.sql) |
| `seed/` | 1 file | Demo seed data for primary flow |
| `policies/` | 1 file | RLS policies for all 11 tables |

#### Layer 3: AI Packages (`packages/ai/`)

| Directory | Files | Purpose |
|-----------|-------|---------|
| `langgraph/` | 3 files | Graph definition, state schema, node implementations barrel |
| `langchain/` | 1 file | LangChain configuration |
| `llms/` | 1 file | Groq + NVIDIA NIM client initialization |
| `tools/` | 1 file | LangChain tool definitions (7 tools) |
| `schemas/` | 1 file | Zod output validation schemas |
| `prompts/` | 1 file | Prompt templates (6 templates) |

#### Layer 4: Shared Packages (`packages/shared/`)

| Directory | Files | Purpose |
|-----------|-------|---------|
| `types/` | 1 file | **Real values** — complete TypeScript interfaces for all 13 data models + API types |
| `constants/` | 1 file | **Real values** — ranking weights, agent node names, input limits |
| `validation/` | 1 file | Input validation function stubs |

#### Layer 5: Root & Documentation

| Location | Files | Purpose |
|----------|-------|---------|
| Root | 6 files | `.env.example`, `.gitignore`, `SECURITY.md`, `DEPLOYMENT.md`, `TESTING.md`, (existing: `AGENTS.md`, `README.md`, etc.) |
| `docs/` | 4 files | `architecture.md`, `security.md`, `deployment.md`, `testing.md` |

---

### Design Decisions

#### Placeholder Depth Strategy

Not all files are equal. Three tiers:

| Tier | Content Level | Files |
|------|---------------|-------|
| **Real values** | Actual working code/data | `theme/index.ts`, `constants/index.ts`, `shared/types/`, `shared/constants/` |
| **Detailed stubs** | JSDoc + planned exports + TODO items | All screen/component/hook/service barrels |
| **Light stubs** | Purpose comment + TODO | Migration SQL, seed SQL, RLS policies |

This ensures the most-referenced files (types, theme, constants) are immediately usable while implementation-heavy files wait for future phases.

#### Why Separate `screens/` from `app/`

Expo Router's `app/` directory is file-based routing — every file becomes a route. Screen **logic** lives in `screens/` as reusable components, while `app/` files are thin route wrappers. This keeps routing clean and screens testable independently.

#### Why Monorepo with `packages/`

The AI logic (`packages/ai/`) runs inside Deno Edge Functions, not in the mobile app. Separating it into a package allows:
- Independent testing of AI logic
- Shared types between mobile and server via `packages/shared/`
- Clear boundary: mobile never imports from `packages/ai/` directly

---

### Dependencies

| Dependency | From | Used For |
|------------|------|----------|
| `IMPLEMENTATION_PLAN.md` | Phase 1 | Database schema (11 tables), screen map (13 screens), Expo Router structure |
| `AGENTS.md` | Phase 2 | Folder structure (Section 16), required nodes (Section 5), env var names (Section 7) |
| `design.md` | Existing | Color palette, typography, spacing values for `theme/index.ts` |
| `rules.md` | Existing | Service categories, booking rules for `constants/index.ts` |

---

### Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Structure changes in future phases | Placeholders are cheap to move; real logic not yet written |
| Too many files overwhelm contributors | Each file has clear JSDoc explaining purpose |
| Shared package import paths break | Use path aliases (`@/`, `@ustad-g/shared/`) configured later |
| Missing directories for future features | Cover all planned features; structure is additive |

---

### Validation Criteria

- [ ] Directory tree matches AGENTS.md Section 16 folder structure
- [ ] All 13 screens from IMPLEMENTATION_PLAN.md Section 6 have files
- [ ] All 4 Edge Functions have placeholder files
- [ ] All 10 LangGraph nodes referenced in barrel export
- [ ] Shared types cover all 11 database tables + API types
- [ ] Theme tokens match design.md color palette exactly
- [ ] `.env.example` lists all env vars from AGENTS.md Section 7
- [ ] `.gitignore` covers node_modules, .env, build artifacts, Expo, Supabase
- [ ] All 4 docs files created (architecture, security, deployment, testing)
- [ ] Root doc files created (SECURITY.md, DEPLOYMENT.md, TESTING.md)
- [ ] Total file count: ~63 files across 5 layers
