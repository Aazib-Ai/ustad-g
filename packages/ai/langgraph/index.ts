/**
 * packages/ai/langgraph/index.ts
 *
 * Ustad G agentic workflow runner.
 *
 * The execution order mirrors the required LangGraph shape:
 * User Request -> Intent -> Location -> Provider Discovery -> Distance ->
 * Ranking -> Booking -> Follow-Up -> Trace Logging, with conditional
 * clarification and failure routes.
 */

import {
  bookingNode,
  clarificationNode,
  distanceCalculationNode,
  failureNode,
  followUpNode,
  intentUnderstandingNode,
  locationResolutionNode,
  providerDiscoveryNode,
  rankingNode,
  traceLoggerNode,
  type AgentNodeDependencies,
} from './nodes';
import {
  createInitialAgentState,
  type AgentState,
  type AgentStatePatch,
  type ServiceRequestGraphInput,
} from './state';

export type { AgentNodeDependencies };
export type { AgentState, AgentStatePatch, ServiceRequestGraphInput };
export { createInitialAgentState };

export async function runUstadGAgentGraph(
  input: ServiceRequestGraphInput,
  deps: AgentNodeDependencies = {},
): Promise<AgentState> {
  let state = createInitialAgentState(input);

  state = await applyNode(state, intentUnderstandingNode(state, deps));
  if (needsClarification(state, ['serviceType', 'location'])) {
    state = await applyNode(state, clarificationNode(state));
    state = await applyNode(state, traceLoggerNode(state, deps));
    return state;
  }

  state = await applyNode(state, locationResolutionNode(state, deps));
  if (needsClarification(state, ['location'])) {
    state = await applyNode(state, clarificationNode(state));
    state = await applyNode(state, traceLoggerNode(state, deps));
    return state;
  }

  state = await applyNode(state, providerDiscoveryNode(state, deps));
  if (state.status === 'failed') {
    state = await applyNode(state, failureNode(state));
    state = await applyNode(state, traceLoggerNode(state, deps));
    return state;
  }

  state = await applyNode(state, distanceCalculationNode(state, deps));
  state = await applyNode(state, rankingNode(state));
  if (!state.selectedProvider) {
    state = await applyNode(state, failureNode(state));
    state = await applyNode(state, traceLoggerNode(state, deps));
    return state;
  }

  state = await applyNode(state, bookingNode(state, deps));
  if (state.status === 'clarification_needed') {
    state = await applyNode(state, traceLoggerNode(state, deps));
    return state;
  }
  if (state.status === 'failed') {
    state = await applyNode(state, failureNode(state));
    state = await applyNode(state, traceLoggerNode(state, deps));
    return state;
  }

  state = await applyNode(state, followUpNode(state, deps));
  state = await applyNode(state, traceLoggerNode(state, deps));
  return state;
}

export const ustadGAgentGraph = {
  invoke: runUstadGAgentGraph,
  nodes: [
    'intentUnderstandingNode',
    'locationResolutionNode',
    'providerDiscoveryNode',
    'distanceCalculationNode',
    'rankingNode',
    'bookingNode',
    'followUpNode',
    'traceLoggerNode',
    'clarificationNode',
    'failureNode',
  ],
};

async function applyNode(
  state: AgentState,
  patchPromise: Promise<AgentStatePatch>,
): Promise<AgentState> {
  const patch = await patchPromise;
  return { ...state, ...patch };
}

function needsClarification(
  state: AgentState,
  fields: Array<'serviceType' | 'location' | 'time'>,
): boolean {
  return state.status === 'clarification_needed'
    || state.missingFields.some((field) => fields.includes(field));
}
