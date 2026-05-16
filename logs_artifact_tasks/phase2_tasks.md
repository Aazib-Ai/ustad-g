# Phase 2 — Create Project Rules (AGENTS.md)

## Task Breakdown

---

### Task 2.1: Review Existing Context Files
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Read `rules.md`, `design.md`, and `IMPLEMENTATION_PLAN.md` to understand existing constraints, design tokens, and architecture decisions |
| **Input** | `rules.md` (661 lines), `design.md` (712 lines), `IMPLEMENTATION_PLAN.md` (672 lines) |
| **Output** | Understanding of all existing rules, design system, and planned architecture |
| **Acceptance** | All three files reviewed; no conflicts between them identified |

---

### Task 2.2: Draft Section 1 — Product Identity
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define what Ustad G IS (agentic AI orchestration platform) and what it is NOT (listing app, chatbot, dashboard). Include the core workflow pipeline. |
| **Output** | Section with workflow diagram and identity statement |
| **Acceptance** | Workflow matches: Request → Intent → Location → Discovery → Distance → Ranking → Booking → Follow-up → Trace |

---

### Task 2.3: Draft Section 2 — Tech Stack
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Create table mapping each layer to its technology. Must match IMPLEMENTATION_PLAN.md stack. |
| **Output** | 12-row table covering all layers from Mobile App to Location & Maps |
| **Acceptance** | All technologies from user requirements present; no additions without justification |

---

### Task 2.4: Draft Sections 3-5 — LLM, LangChain, LangGraph Rules
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define: (3) Groq vs NVIDIA NIM roles + fallback chains, (4) LangChain usage rules + "never raw output" mandate, (5) LangGraph nodes, state shape, conditional routing |
| **Output** | Three sections with: provider table, fallback order, 10 required nodes table, state field list, routing rules |
| **Acceptance** | 10 nodes defined; state has 20+ fields; routing covers missing fields, no providers, booking failure |

---

### Task 2.5: Draft Section 6 — Google Maps Integration
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define 6 APIs used, client/server key split, and fallback for each failure mode |
| **Output** | Section with API list, key restriction rules, 4 fallback scenarios |
| **Acceptance** | Server-side calls use server keys only; mobile uses restricted keys; all 3 fallbacks defined |

---

### Task 2.6: Draft Sections 7-9 — Security (Keys, RLS, Privacy)
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define: (7) exact env var names for mobile vs server, (8) RLS policies for all 11 tables with per-role matrix, (9) data privacy rules for trace sanitization |
| **Output** | Three sections with: env var lists, RLS policy table, privacy do/don't lists |
| **Acceptance** | 4 mobile vars, 9 server vars named; 11 tables with RLS; 5 enforcement rules; trace sanitization rules |

---

### Task 2.7: Draft Sections 10-13 — Ranking, Booking, Follow-up, Trace
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define: (10) deterministic ranking formula with weights summing to 1.00, (11) 9-step booking creation checklist, (12) reminder + follow-up rules, (13) required trace fields and timeline |
| **Output** | Scoring formula, booking steps, follow-up rules, trace field list + 6-step timeline |
| **Acceptance** | Weights: 0.30+0.25+0.25+0.10+0.10=1.00; booking code format UG-YYYY-XXXXXX; 14 trace fields defined |

---

### Task 2.8: Draft Section 14 — Input Validation
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define 3-layer validation (mobile, Edge Function, database) with specific limits per field |
| **Output** | Validation layers table + specific character/format limits |
| **Acceptance** | NL input 500 chars, names 100 chars, booking code regex, injection rejection |

---

### Task 2.9: Draft Sections 15-17 — UI, Architecture, State Management
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define: (15) UI color palette + avoid list from design.md, (16) folder structure + TypeScript rules, (17) 5 required states per screen |
| **Output** | Color hex codes, avoid list, folder tree, 5-state table |
| **Acceptance** | Colors match design.md; folder structure matches Phase 3 plan; all 5 states defined |

---

### Task 2.10: Draft Sections 18-20 — Errors, Performance, Testing
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define: (18) 14 explicit error cases with responses, (19) performance rules for mobile/Supabase/Edge Functions, (20) required tests per layer |
| **Output** | Error table with 14 rows, performance bullet lists, test case lists |
| **Acceptance** | All 14 error cases from user requirements covered; fallback for every external dependency |

---

### Task 2.11: Draft Sections 21-24 — Docs, Git, Demo, Final Principle
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Define: (21) 10 required documentation files, (22) git hygiene rules, (23) demo flow that must work before new features, (24) north star identity statement |
| **Output** | Doc files table, git rules, demo flow with expected I/O, principle quote |
| **Acceptance** | 10 doc files listed; demo matches "Mujhe kal subah G-13 mein AC technician chahiye" flow |

---

### Task 2.12: Validate & Finalize AGENTS.md
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Cross-reference all 24 sections against user requirements, IMPLEMENTATION_PLAN.md, design.md, and rules.md. Check for conflicts, gaps, or inconsistencies. Write final file to project root. |
| **Output** | `AGENTS.md` at project root — 550 lines, 24 sections |
| **Acceptance** | All 24 user requirements covered; no conflicts with existing files; file written and verified |

---

## Summary

| Metric | Value |
|--------|-------|
| Total tasks | 12 |
| Completed | 12 ✅ |
| Files created | 1 (`AGENTS.md`) |
| Sections written | 24 |
| Lines | ~550 |
| Status | **Phase 2 Complete** |
