# Ustad G — Development Rules

## 1. Project Identity

Project Name:

Ustad G

Project Type:

Agentic AI Service Booking Platform

Target Market:

Informal economy service providers and customers.

Main Use Case:

A user requests a local service in Urdu, Roman Urdu, or English. The system understands the request, finds matching nearby providers, ranks them, creates a booking, schedules follow-up, and shows agent trace logs.

Main Demo Input:

Mujhe kal subah G-13 mein AC technician chahiye

Expected Output:

Service Type: AC Technician
Location: G-13, Islamabad
Time: Tomorrow Morning
Language: Roman Urdu
Recommended Provider: CoolTech AC Services
Booking: Confirmed for tomorrow 9:00 AM
Reminder: 8:30 AM tomorrow
Trace: Full workflow visible

2. Final Tech Stack

Use only this core stack unless there is a strong reason to add something else.

Frontend: React Native + Expo + TypeScript
Backend/BaaS: Supabase
Database: Supabase PostgreSQL
Auth: Supabase Auth
Storage: Supabase Storage
Realtime: Supabase Realtime
Server Functions: Supabase Edge Functions
Agent Framework: LangChain + LangGraph
LLMs: Groq + NVIDIA NIM
Maps/Location: Google Maps Platform
3. Architecture Rule

The mobile app must never directly call sensitive external APIs.

Mobile app can call:

Supabase Auth
Supabase database with RLS
Supabase Edge Functions
Restricted public-safe services only

Mobile app must not directly call:

Groq API
NVIDIA NIM API
Google server-side API keys
Supabase service role key
Any unrestricted secret API

All sensitive operations must run inside:

Supabase Edge Functions
4. Environment Variable Rules

Allowed in mobile app:

EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_APP_ENV=

Server-only:

SUPABASE_SERVICE_ROLE_KEY=
GROQ_API_KEY=
GROQ_MODEL=
NVIDIA_NIM_API_KEY=
NVIDIA_NIM_BASE_URL=
NVIDIA_NIM_MODEL=
GOOGLE_MAPS_API_KEY=
GOOGLE_PLACES_API_KEY=
GOOGLE_GEOCODING_API_KEY=
GOOGLE_DISTANCE_MATRIX_API_KEY=

Rules:

Never hardcode secrets.
Never commit .env.
Always update .env.example.
Never expose service role key in mobile.
Never expose Groq or NVIDIA keys in mobile.
Google Maps keys must be restricted.
Server keys must only run server-side.
5. Supabase Security Rules

Enable Row Level Security on every production table.

Required tables:

profiles
service_categories
providers
provider_services
availability_slots
bookings
reminders
follow_ups
agent_traces
reviews

RLS rules:

Users can only update their own profile.
Customers can only view their own bookings.
Providers can only view bookings assigned to them.
Providers can only update their own availability.
Admin can manage all records.
Public write access is forbidden.
Agent traces must only be visible to relevant users.
Reviews can only be created by customers after completed bookings.

Never rely only on frontend checks. Security must be enforced in Supabase policies and Edge Functions.

6. Data Privacy Rules

Do not store unnecessary personal data.

Never log:

API keys
Access tokens
Refresh tokens
Full phone numbers if not needed
Exact sensitive personal data
Private auth session data

Agent trace logs must be sanitized before saving.

Agent trace may store:

Parsed service type
General location area
Selected provider
Tool used
Decision reason
Status
Timestamp

Agent trace must not store:

Secrets
Raw auth tokens
Private credentials
Sensitive personal details
7. Agentic Workflow Rules

Ustad G must not be a simple listing app.

It must demonstrate a real agentic workflow:

User Request
↓
Intent Understanding
↓
Location Resolution
↓
Provider Discovery
↓
Distance Calculation
↓
Provider Ranking
↓
Booking Creation
↓
Follow-Up Scheduling
↓
Agent Trace Logging

Every major step must be logged.

Required LangGraph nodes:

intentUnderstandingNode
locationResolutionNode
providerDiscoveryNode
distanceCalculationNode
rankingNode
bookingNode
followUpNode
traceLoggerNode
clarificationNode
failureNode
8. LangChain Rules

Use LangChain for:

Prompt templates
LLM calls
Structured output parsing
Tool wrappers
Groq integration
NVIDIA NIM integration
Google Maps tool wrappers
Supabase action wrappers

Do not return unvalidated raw LLM output directly to the app.

All LLM outputs must be:

Parsed
Validated
Sanitized
Converted into structured data
9. LangGraph Rules

Use LangGraph for orchestration.

Graph state must include:

userId
sessionId
rawInput
language
serviceType
locationText
city
area
latitude
longitude
requestedDate
requestedTime
normalizedSlot
urgency
missingFields
providers
rankedProviders
selectedProvider
booking
followUp
traceLogs
status
clarificationQuestion
errors

Conditional routing rules:

If service type is missing, ask clarification.
If location is missing, ask clarification.
If time is missing, suggest available slots.
If providers are found, continue to ranking.
If no providers are found, suggest alternative provider/time/area.
If booking fails, show safe fallback.
Always log the step.
10. LLM Provider Rules

Use Groq for:

Fast intent parsing
Chat interaction
Low-latency assistant responses
Roman Urdu understanding

Use NVIDIA NIM for:

Recommendation explanation
Ranking explanation
Follow-up message generation
Advanced reasoning
Future RAG compatibility

Fallback order:

NVIDIA NIM → Groq → deterministic template
Groq → deterministic parser

If any LLM fails, the app must still work with fallback logic.

11. Google Maps Rules

Use Google Maps Platform for:

Places autocomplete
Geocoding
Reverse geocoding
Distance Matrix
Current location
Map display

Rules:

Do not expose unrestricted Google API keys.
Use server-side calls for geocoding and distance calculation.
Use restricted mobile key only for map display if required.
If Google Maps API is unavailable, use mock location resolver.
If Distance Matrix fails, use Haversine distance fallback.
12. Provider Ranking Rules

Ranking must be deterministic.

Do not let the LLM decide the score directly.

Scoring formula:

Final Score =
rating_score * 0.30 +
distance_score * 0.25 +
availability_score * 0.25 +
completed_jobs_score * 0.10 +
verification_score * 0.10

Rules:

Available providers rank above unavailable providers.
Same area gets distance advantage.
Exact slot match gets availability advantage.
Verified providers get bonus.
More completed jobs improves trust.
Higher rating improves score.
LLM can explain the result, but not invent score.
13. Booking Rules

Booking must create a real database state change.

Booking creation must:

Validate authenticated user
Validate provider exists
Validate slot is available
Prevent double booking
Create booking record
Update availability slot status
Generate booking code
Create confirmation message
Log booking trace

Do not trust client-provided provider data.

Booking code format:

UG-YYYY-XXXXXX

Example:

UG-2026-001234
14. Follow-Up Rules

After booking confirmation, create:

Reminder record
Follow-up record
Agent trace log

MVP reminder:

In-app reminder only

Production-ready adapters:

Push notification
WhatsApp
SMS
Email

Do not send real messages unless configured.

15. Agent Trace Rules

Every agent step must create a trace log.

Required trace fields:

session_id
booking_id
user_id
agent_name
node_name
action
input
output
decision_reason
tool_used
status
created_at

Trace must be:

Human-readable
Structured JSON
Safe
Sanitized
Useful for demo
Useful for debugging

Trace screen must show:

Intent Parsed
Location Resolved
Providers Found
Ranked Options
Booking Created
Reminder Scheduled
16. Mobile UI Rules

Design must follow design.md.

Core screens:

Home
AI Chat / Voice
Bookings
Profile
Request Summary
Provider Matching
Provider Detail
Booking Confirmation
Agent Trace

Mobile app rules:

Use TypeScript.
Use reusable components.
Use clean folder structure.
Keep UI mobile-friendly.
Add loading states.
Add empty states.
Add error states.
Add success states.
Use safe area handling.
Avoid layout overflow.
Avoid tiny text.
Avoid clutter.
17. Navigation Rules

Main bottom tabs:

Home
Bookings
Chat
Profile

Optional:

New Request

Rules:

Home is primary entry.
AI Chat / Voice can be accessed from Home and bottom nav.
Bookings shows booking history.
Profile shows account and settings.
Agent Trace can be accessed from booking confirmation and booking detail.
18. Component Rules

Create reusable components:

AppScreen
AppHeader
PrimaryButton
SecondaryButton
IconButton
TextInputCard
ServiceChip
ServiceCard
ProviderCard
TrustScoreBadge
BookingCard
TimelineItem
ActionCard
EmptyState
ErrorState
LoadingState
BottomTabBar
SectionHeader
MetricPill

Do not duplicate UI logic across screens.

19. Error Handling Rules

Handle these cases:

Missing service type
Missing location
Missing time
Unknown area
No providers found
Provider unavailable
Slot already booked
Network error
Supabase auth expired
Groq unavailable
NVIDIA NIM unavailable
Google Maps unavailable
User denies location permission
Booking creation fails
RLS permission error

Every error must show:

Friendly message
Suggested action
Retry option where useful
Safe logging

Never show raw stack traces to users.

20. Performance Rules

Mobile:

Avoid unnecessary re-renders.
Memoize provider cards.
Lazy-load heavy screens.
Optimize images.
Use pagination.
Use skeleton loading.
Avoid blocking UI during AI calls.

Supabase:

Select only required columns.
Use indexes.
Paginate provider and booking queries.
Avoid unnecessary realtime subscriptions.
Cache service categories.

Edge Functions:

Add timeout handling.
Add fallback behavior.
Log performance timing per node.
Return partial safe results where possible.
21. Testing Rules

Required tests:

Intent parsing: Roman Urdu
Intent parsing: English
Intent parsing: Urdu
Missing service
Missing location
Missing time
Provider discovery
Ranking logic
Booking creation
Double booking prevention
Follow-up creation
Trace logging
RLS access
Fallback when Groq fails
Fallback when NVIDIA NIM fails
Fallback when Google Maps fails

Mobile test checklist:

Auth flow
Home request flow
AI chat flow
Voice simulation
Provider matching
Booking confirmation
Agent trace
Bookings screen
Profile screen
Error states
22. Documentation Rules

Maintain these files:

README.md
design.md
rules.md
SECURITY.md
DEPLOYMENT.md
TESTING.md
ARCHITECTURE.md
DEMO_SCRIPT.md

README must include:

Project overview
Problem statement
Solution
Tech stack
Architecture
Agent workflow
Supabase schema
Security model
Setup
Environment variables
Running locally
Testing
Deployment
Demo flow
Limitations
Future improvements
23. Production Readiness Rules

Before production, verify:

No hardcoded secrets
RLS enabled
RLS policies tested
Edge Functions secured
Inputs validated
Logs sanitized
Errors handled
Booking state changes work
Double booking prevented
Agent trace works
Fallbacks work
Mobile UI polished
Documentation complete
Deployment guide complete
24. Hackathon Demo Rules

The demo flow must work perfectly:

User enters:
Mujhe kal subah G-13 mein AC technician chahiye

App extracts:
AC Technician
G-13, Islamabad
Tomorrow Morning
Roman Urdu

App recommends:
CoolTech AC Services

App books:
Tomorrow 9:00 AM

App schedules:
Reminder at 8:30 AM

App shows:
Agent trace timeline

Do not add new features until this flow is stable.

25. Final Product Principle

Always build Ustad G as:

A premium, mobile-first, agentic AI service orchestration app for trusted local services.

Never reduce it to:

A simple provider listing app
A generic chatbot
A complex dashboard
A futuristic AI toy