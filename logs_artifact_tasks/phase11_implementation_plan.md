# Phase 11 — LangChain + LangGraph Base Setup

## Implementation Plan

### Architecture

```
packages/ai/
├── schemas/
│   └── serviceRequestSchema.ts    ← Zod schemas for all LLM I/O
├── llms/
│   ├── groqClient.ts              ← Groq (fast intent + chat)
│   ├── nvidiaNimClient.ts         ← NVIDIA NIM (reasoning)
│   ├── mockLlmClient.ts           ← Dev/test mock
│   └── index.ts                   ← Fallback chain wrapper
├── langchain/
│   ├── prompts/
│   │   ├── intentPrompt.ts        ← Intent parsing prompt
│   │   ├── clarificationPrompt.ts ← Missing field questions
│   │   └── explanationPrompt.ts   ← Ranking explanation
│   ├── parsers/
│   │   └── structuredOutputParser.ts
│   └── index.ts                   ← Barrel export
├── tools/
│   ├── googleMapsTool.ts          ← Geocoding + Distance Matrix
│   ├── supabaseTool.ts            ← Provider search + slot check
│   ├── bookingTool.ts             ← Booking creation
│   ├── traceTool.ts               ← Trace logging
│   └── index.ts                   ← Barrel export
├── langgraph/
│   ├── state.ts                   ← AgentState (23 fields)
│   ├── graph.ts                   ← Graph definition + compile
│   ├── nodes/
│   │   ├── intentUnderstandingNode.ts
│   │   ├── locationResolutionNode.ts
│   │   ├── providerDiscoveryNode.ts
│   │   ├── distanceCalculationNode.ts
│   │   ├── rankingNode.ts
│   │   ├── bookingNode.ts
│   │   ├── followUpNode.ts
│   │   ├── traceLoggerNode.ts
│   │   ├── clarificationNode.ts
│   │   ├── failureNode.ts
│   │   └── index.ts
│   └── index.ts
└── index.ts                       ← Package entry point
```

### Graph Flow

```
START → intentUnderstanding
  ├── missingFields? → clarification → END
  └── complete → locationResolution
      → providerDiscovery
        ├── no providers? → failure → traceLogger → END
        └── found → distanceCalculation → ranking
            → booking
              ├── fail? → failure → traceLogger → END
              └── success → followUp → traceLogger → END
```

### Deliverables: ~25 files

| Category | Count | Key Rules |
|----------|-------|-----------|
| Schemas | 1 file (5 Zod schemas) | Validate ALL LLM output |
| LLM Clients | 4 files | Groq → NIM → Mock fallback |
| Prompts | 3 templates | Roman Urdu/English/Urdu |
| Parsers | 1 file | Structured output with Zod |
| Tools | 5 files | Google Maps, Supabase, Booking, Trace |
| Graph State | 1 file (23 fields) | Full agent context |
| Nodes | 11 files | 10 nodes + barrel |
| Graph | 1 file | Compiled StateGraph |
