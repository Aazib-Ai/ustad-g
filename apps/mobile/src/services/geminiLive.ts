/**
 * apps/mobile/src/services/geminiLive.ts
 *
 * Gemini Live API — Real-time bidirectional voice session manager.
 *
 * Architecture:
 *   1. Call gemini-live-session Edge Function → get session config + API key
 *   2. Open WebSocket to Gemini Live API directly (client-side)
 *   3. Stream mic audio in → receive audio + text + function calls out
 *   4. When Gemini calls a function → POST to orchestrate-service-request (voice mode)
 *   5. Return tool result to Gemini via WebSocket
 *   6. Emit structured events (providers, bookingConfirm, booking) to UI layer
 *
 * AGENTS.md §7: GEMINI_API_KEY stays server-side in the Edge Function.
 * Only a session-scoped key comes to mobile.
 */

import { supabase } from '../lib/supabase';
import type { RankedProviderResult, BookingConfirmData, BookingSuccessData } from './agent';

// ─── Types ────────────────────────────────────────────────────────────────────

export type GeminiLiveStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'user_speaking'
  | 'gemini_speaking'
  | 'processing'
  | 'error'
  | 'ended';

export interface TranscriptLine {
  role: 'user' | 'gemini';
  text: string;
  timestamp: Date;
  isPartial?: boolean;
}

export interface AgentStep {
  id: string;
  title: string;
  status: 'pending' | 'active' | 'completed' | 'failed';
}

export interface GeminiLiveEvent {
  type: 'status' | 'transcript' | 'audio' | 'providers' | 'bookingConfirm' | 'bookingSuccess' | 'agentSteps' | 'error';
  payload: unknown;
}

export type GeminiLiveEventHandler = (event: GeminiLiveEvent) => void;

interface SessionConfig {
  sessionId: string;
  apiKey: string;
  modelName: string;
  systemInstruction: string;
  toolDeclarations: Record<string, unknown>[];
  userId: string;
  userLocation?: { lat: number; lng: number } | null;
}

// ─── GeminiLiveSession ────────────────────────────────────────────────────────

export class GeminiLiveSession {
  private ws: WebSocket | null = null;
  private config: SessionConfig | null = null;
  private handlers: GeminiLiveEventHandler[] = [];
  private audioQueue: ArrayBuffer[] = [];
  private isPlayingAudio = false;
  private pendingFunctionCalls: Map<string, string> = new Map(); // callId → functionName
  private userLocation?: { lat: number; lng: number };
  private isMuted = false;
  private currentStatus: GeminiLiveStatus = 'idle';

  // ── Event subscription ────────────────────────────────────────────────────

  on(handler: GeminiLiveEventHandler): () => void {
    this.handlers.push(handler);
    return () => {
      this.handlers = this.handlers.filter((h) => h !== handler);
    };
  }

  private emit(event: GeminiLiveEvent) {
    this.handlers.forEach((h) => {
      try { h(event); } catch (e) { /* never throw from handler */ }
    });
  }

  private setStatus(status: GeminiLiveStatus) {
    this.currentStatus = status;
    this.emit({ type: 'status', payload: status });
  }

  // ── Initialize + connect ──────────────────────────────────────────────────

  async connect(userLocation?: { lat: number; lng: number }): Promise<void> {
    this.userLocation = userLocation;
    this.setStatus('connecting');

    try {
      // 1. Get session config from Edge Function
      const { data, error } = await supabase.functions.invoke('gemini-live-session', {
        body: { location: userLocation || null },
      });

      if (error || !data) {
        throw new Error(error?.message || 'Failed to get session config');
      }

      this.config = data as SessionConfig;

      // 2. Open WebSocket to Gemini Live
      await this._openWebSocket();
    } catch (e) {
      console.error('[GeminiLive] Connect error:', (e as Error).message);
      this.setStatus('error');
      this.emit({ type: 'error', payload: (e as Error).message });
      throw e;
    }
  }

  private _openWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.config) { reject(new Error('No config')); return; }

      const { apiKey, modelName } = this.config;
      // Gemini Live WebSocket endpoint
      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${apiKey}`;

      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        // Send the BidiGenerateContentSetup message
        this._sendSetup();
      };

      ws.onmessage = async (event) => {
        try {
          const raw = typeof event.data === 'string' ? event.data : await (event.data as Blob).text();
          const msg = JSON.parse(raw);
          await this._handleServerMessage(msg, resolve);
        } catch (e) {
          console.warn('[GeminiLive] Parse error:', e);
        }
      };

      ws.onerror = (e) => {
        console.error('[GeminiLive] WebSocket error:', e);
        this.setStatus('error');
        this.emit({ type: 'error', payload: 'Connection error. Please try again.' });
        reject(new Error('WebSocket error'));
      };

      ws.onclose = (e) => {
        if (this.currentStatus !== 'ended' && this.currentStatus !== 'error') {
          this.setStatus('ended');
        }
      };
    });
  }

  private _sendSetup() {
    if (!this.config || !this.ws) return;

    const setupMsg = {
      setup: {
        model: this.config.modelName,
        generation_config: {
          response_modalities: ['AUDIO', 'TEXT'],
          speech_config: {
            voice_config: {
              prebuilt_voice_config: { voice_name: 'Aoede' },
            },
          },
        },
        system_instruction: {
          parts: [{ text: this.config.systemInstruction }],
        },
        tools: [
          {
            function_declarations: this.config.toolDeclarations,
          },
        ],
      },
    };

    this._wsSend(setupMsg);
  }

  private async _handleServerMessage(msg: Record<string, unknown>, setupResolve?: (v: void) => void) {
    // Setup complete
    if (msg.setupComplete !== undefined) {
      this.setStatus('connected');
      if (setupResolve) setupResolve();
      return;
    }

    const serverContent = msg.serverContent as Record<string, unknown> | undefined;
    const toolCall = msg.toolCall as Record<string, unknown> | undefined;

    // ── Tool call from Gemini ──────────────────────────────────────────────
    if (toolCall) {
      const functionCalls = (toolCall.functionCalls as Record<string, unknown>[]) || [];
      this.setStatus('processing');

      // Emit agent steps update
      this._emitAgentStep(functionCalls[0]?.name as string);

      for (const fc of functionCalls) {
        const callId = fc.id as string;
        const name = fc.name as string;
        const args = (fc.args as Record<string, unknown>) || {};

        this.pendingFunctionCalls.set(callId, name);

        try {
          // Execute tool via our Edge Function (secure, server-side)
          const toolResult = await this._executeToolViaEdgeFunction(name, args);

          // Emit structured UI events based on tool type
          this._handleToolResult(name, toolResult);

          // Return result to Gemini
          this._sendToolResponse(callId, name, toolResult);
        } catch (e) {
          console.error('[GeminiLive] Tool execution failed:', name, e);
          this._sendToolResponse(callId, name, { success: false, error: 'Tool execution failed' });
        }
      }
      return;
    }

    // ── Server content (audio/text) ───────────────────────────────────────
    if (serverContent) {
      const modelTurn = serverContent.modelTurn as Record<string, unknown> | undefined;
      const turnComplete = serverContent.turnComplete as boolean | undefined;
      const interrupted = serverContent.interrupted as boolean | undefined;

      if (interrupted) {
        this.setStatus('user_speaking');
        return;
      }

      if (modelTurn) {
        this.setStatus('gemini_speaking');
        const parts = (modelTurn.parts as Record<string, unknown>[]) || [];

        for (const part of parts) {
          // Audio part → queue for playback
          if (part.inlineData) {
            const inlineData = part.inlineData as { mimeType: string; data: string };
            const audioBuffer = this._base64ToArrayBuffer(inlineData.data);
            this.emit({ type: 'audio', payload: audioBuffer });
          }
          // Text part → transcript
          if (part.text) {
            this.emit({
              type: 'transcript',
              payload: {
                role: 'gemini',
                text: part.text as string,
                timestamp: new Date(),
                isPartial: !turnComplete,
              } as TranscriptLine,
            });
          }
        }
      }

      if (turnComplete) {
        if (this.currentStatus === 'gemini_speaking') {
          this.setStatus('connected');
        }
      }
    }
  }

  // ── Tool execution via Edge Function ──────────────────────────────────────

  private async _executeToolViaEdgeFunction(
    toolName: string,
    toolArgs: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const { data, error } = await supabase.functions.invoke('orchestrate-service-request', {
      body: {
        source: 'voice',
        toolName,
        toolArgs,
        location: this.userLocation || null,
      },
    });

    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>).result as Record<string, unknown>;
  }

  // ── Emit structured UI events ─────────────────────────────────────────────

  private _handleToolResult(toolName: string, result: Record<string, unknown>) {
    switch (toolName) {
      case 'search_providers': {
        if (result.success && result.providers) {
          this.emit({ type: 'providers', payload: result.providers as RankedProviderResult[] });
          this.emit({
            type: 'agentSteps',
            payload: [
              { id: '1', title: 'Intent Understood', status: 'completed' },
              { id: '2', title: 'Providers Found', status: 'completed' },
              { id: '3', title: 'Ranked by Trust & Distance', status: 'completed' },
            ] as AgentStep[],
          });
        }
        break;
      }
      case 'create_booking': {
        if (result.success && result.booking) {
          this.emit({ type: 'bookingSuccess', payload: result.booking as BookingSuccessData });
          this.emit({
            type: 'agentSteps',
            payload: [
              { id: '1', title: 'Intent Understood', status: 'completed' },
              { id: '2', title: 'Provider Selected', status: 'completed' },
              { id: '3', title: 'Booking Created', status: 'completed' },
              { id: '4', title: 'Reminder Scheduled', status: 'completed' },
            ] as AgentStep[],
          });
        }
        break;
      }
    }
  }

  private _emitAgentStep(toolName: string) {
    const stepMap: Record<string, string> = {
      search_providers: 'Searching providers near you...',
      check_availability: 'Checking availability...',
      create_booking: 'Creating your booking...',
      get_user_bookings: 'Loading your bookings...',
      geocode_location: 'Resolving location...',
    };

    this.emit({
      type: 'agentSteps',
      payload: [
        { id: '1', title: 'Understanding your request...', status: 'completed' },
        { id: '2', title: stepMap[toolName] || 'Processing...', status: 'active' },
      ] as AgentStep[],
    });
  }

  // ── Send audio from mic ───────────────────────────────────────────────────

  sendAudioChunk(base64AudioData: string) {
    if (this.isMuted || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this._wsSend({
      realtimeInput: {
        mediaChunks: [{ mimeType: 'audio/pcm;rate=16000', data: base64AudioData }],
      },
    });
  }

  // ── Send a text turn (for tap-based interactions) ────────────────────────

  sendTextTurn(text: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    // Emit user transcript immediately for responsiveness
    this.emit({
      type: 'transcript',
      payload: { role: 'user', text, timestamp: new Date() } as TranscriptLine,
    });

    this._wsSend({
      clientContent: {
        turns: [{ role: 'user', parts: [{ text }] }],
        turnComplete: true,
      },
    });
  }

  // ── Send tool response ────────────────────────────────────────────────────

  private _sendToolResponse(callId: string, name: string, result: Record<string, unknown>) {
    this._wsSend({
      toolResponse: {
        functionResponses: [
          {
            id: callId,
            name,
            response: result,
          },
        ],
      },
    });
  }

  // ── Mute / unmute ─────────────────────────────────────────────────────────

  setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  // ── Disconnect ────────────────────────────────────────────────────────────

  disconnect() {
    this.setStatus('ended');
    if (this.ws) {
      this.ws.close(1000, 'User ended call');
      this.ws = null;
    }
    this.handlers = [];
    this.pendingFunctionCalls.clear();
    this.audioQueue = [];
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private _wsSend(msg: Record<string, unknown>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(msg));
  }

  private _base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

// ─── Singleton factory ────────────────────────────────────────────────────────

let _activeSession: GeminiLiveSession | null = null;

export function createGeminiLiveSession(): GeminiLiveSession {
  // Disconnect any existing session
  if (_activeSession) {
    _activeSession.disconnect();
  }
  _activeSession = new GeminiLiveSession();
  return _activeSession;
}

export function getActiveSession(): GeminiLiveSession | null {
  return _activeSession;
}
