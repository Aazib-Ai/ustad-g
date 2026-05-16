/**
 * packages/ai/langgraph/nodes/index.ts
 * 
 * LangGraph node implementations.
 * Each node is a function that takes AgentState and returns partial updates.
 * 
 * Exports:
 *   intentUnderstandingNode  — Parse NL input via Groq
 *   locationResolutionNode   — Geocode area via Google Maps
 *   providerDiscoveryNode    — Query Supabase for providers
 *   distanceCalculationNode  — Calc distances via Google Distance Matrix
 *   rankingNode              — Deterministic scoring
 *   bookingNode              — Create booking in DB
 *   followUpNode             — Create reminder + follow-up
 *   traceLoggerNode          — Persist all trace logs
 *   clarificationNode        — Generate follow-up question
 *   failureNode              — Generate friendly error
 */

// TODO: Implement each node
