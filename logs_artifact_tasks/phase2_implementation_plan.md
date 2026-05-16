# Phase 2 — Create Project Rules (AGENTS.md)

## Implementation Plan

---

### Objective
Create a comprehensive `AGENTS.md` file that governs all future development decisions for Ustad G. This file serves as the single source of truth for every contributor and AI agent working on the project.

### Why This Matters
Without a rules document, development diverges — different agents make conflicting architecture decisions, security holes appear, and the app drifts from its identity as an agentic AI orchestration platform into a generic listing app. AGENTS.md prevents this by codifying 24 non-negotiable rules.

---

### Scope

| Area | What to Define |
|------|---------------|
| Product Identity | What Ustad G is and is NOT |
| Tech Stack | Exact technologies per layer |
| LLM Providers | Groq vs NVIDIA NIM roles + fallback chains |
| LangChain | Prompt templates, structured output, tool wrapping rules |
| LangGraph | Required nodes, state shape, conditional routing |
| Google Maps | 6 APIs, client/server split, fallback strategy |
| Security — Keys | EXPO_PUBLIC_ vs server-only separation |
| Security — RLS | Policies per table per role |
| Security — Privacy | What can/cannot be logged |
| Ranking | Deterministic formula with weights |
| Booking | Real DB state changes, double-booking prevention |
| Follow-ups | Reminder + follow-up creation rules |
| Agent Traces | Required fields, sanitization, timeline |
| Input Validation | Limits per field, 3-layer validation |
| UI Design | Color palette, typography, avoid list |
| Architecture | Folder structure, TypeScript rules |
| State Management | 5 required states per screen |
| Error Handling | 14 explicit error cases with responses |
| Performance | Mobile, Supabase, Edge Function optimization |
| Testing | Required test cases per layer |
| Documentation | 10 required files |
| Code Quality | Git hygiene, ESLint, Prettier |
| Demo Readiness | Primary flow must work before new features |
| Final Principle | North star identity statement |

### Dependencies
- `IMPLEMENTATION_PLAN.md` (Phase 1) — provides the architecture and database plan that AGENTS.md references
- `design.md` — provides the UI design tokens that Section 15 codifies
- `rules.md` — existing rules file that AGENTS.md supersedes as the authoritative source

### Approach
1. Organize rules into 24 numbered sections for easy reference
2. Use tables for structured data (tech stack, error cases, RLS policies)
3. Include code blocks for formulas, state shapes, and environment variables
4. Cross-reference IMPLEMENTATION_PLAN.md and design.md where needed
5. End with a "Final Principle" to anchor all future decisions

### Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Rules too vague → ignored | Use specific values (weights, char limits, exact env var names) |
| Rules too rigid → blocking | Include fallback chains and "unless documented reason" escape valve |
| Rules contradict existing files | Align with rules.md and design.md; AGENTS.md is authoritative |
| Rules become stale | Reference it in every phase; update when architecture changes |

### Output
- `AGENTS.md` at project root — 24 sections, ~550 lines
- Replaces `rules.md` as the authoritative development guide

### Validation Criteria
- [ ] All 24 rules from user request are covered
- [ ] Tech stack matches IMPLEMENTATION_PLAN.md
- [ ] Security rules specify exact env var names
- [ ] RLS policies cover all 11 tables
- [ ] Ranking formula weights sum to 1.00
- [ ] UI rules match design.md color palette
- [ ] Demo flow matches IMPLEMENTATION_PLAN.md core demo
- [ ] File is well-structured with table of contents via sections
