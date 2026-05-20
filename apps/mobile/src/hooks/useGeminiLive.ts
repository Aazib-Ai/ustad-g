/**
 * apps/mobile/src/hooks/useGeminiLive.ts
 *
 * React hook wrapping the GeminiLiveSession service.
 * Manages all state for the GeminiVoiceOverlay screen.
 *
 * Handles:
 *  - Session lifecycle (connect / disconnect)
 *  - REAL mic audio capture & streaming via PcmRecorder
 *  - Audio playback via AudioPlayer (proper WAV wrapping)
 *  - UI state: providers, bookingConfirm, bookingSuccess, agentSteps, transcript
 *
 * FIXED: Previously mic audio was recorded for visual metering only.
 * Now audio is actually captured as PCM chunks, base64-encoded, and streamed
 * to Gemini Live API via WebSocket using sendAudioChunk().
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import { createGeminiLiveSession, GeminiLiveSession } from '../services/geminiLive';
import { PcmRecorder } from '../services/pcmRecorder';
import { AudioPlayer } from '../services/audioPlayer';
import type {
  GeminiLiveStatus,
  TranscriptLine,
  AgentStep,
  GeminiLiveEvent,
} from '../services/geminiLive';
import type { RankedProviderResult, BookingSuccessData } from '../services/agent';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BookingConfirmVoice {
  providerName: string;
  serviceType: string;
  location: string;
  time: string;
  rating: number;
  verified: boolean;
  priceMin?: number;
  priceMax?: number;
  distance?: string;
  providerId?: string;
  slotId?: string;
}

export interface UseGeminiLiveReturn {
  status: GeminiLiveStatus;
  connect: (location?: { lat: number; lng: number }) => Promise<void>;
  disconnect: () => void;
  isMuted: boolean;
  toggleMute: () => void;
  providers: RankedProviderResult[] | null;
  bookingSuccess: BookingSuccessData | null;
  agentSteps: AgentStep[];
  transcriptLines: TranscriptLine[];
  sendTextTurn: (text: string) => void;
  clearProviders: () => void;
  audioLevels: number[];    // 20 values 0–1 for waveform
  isGeminiSpeaking: boolean;
  isUserSpeaking: boolean;
  errorMessage: string | null;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useGeminiLive(): UseGeminiLiveReturn {
  const [status, setStatus] = useState<GeminiLiveStatus>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [providers, setProviders] = useState<RankedProviderResult[] | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<BookingSuccessData | null>(null);
  const [agentSteps, setAgentSteps] = useState<AgentStep[]>([]);
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLine[]>([]);
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(20).fill(0.1));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sessionRef = useRef<GeminiLiveSession | null>(null);
  const recorderRef = useRef<PcmRecorder | null>(null);
  const playerRef = useRef<AudioPlayer | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);
  const isMutedRef = useRef(false); // Track mute state in ref for recorder callback

  const isGeminiSpeaking = status === 'gemini_speaking';
  const isUserSpeaking = status === 'user_speaking';

  // Keep muted ref in sync
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // ── Animate audio levels when Gemini is speaking ──────────────────────────
  // (User speaking levels come from real mic metering via PcmRecorder)
  useEffect(() => {
    if (!isGeminiSpeaking) return;

    const timer = setInterval(() => {
      setAudioLevels(Array.from({ length: 20 }, () => {
        return Math.max(0.05, Math.min(1, 0.4 + (Math.random() - 0.5) * 0.7));
      }));
    }, 80);

    return () => clearInterval(timer);
  }, [isGeminiSpeaking]);

  // Reset levels when idle
  useEffect(() => {
    if (!isGeminiSpeaking && !isUserSpeaking) {
      setAudioLevels(Array(20).fill(0.08));
    }
  }, [isGeminiSpeaking, isUserSpeaking]);

  // ── Handle session events ─────────────────────────────────────────────────

  const handleEvent = useCallback((event: GeminiLiveEvent) => {
    switch (event.type) {
      case 'status':
        console.log('[useGeminiLive] 🟢 Status changed:', event.payload);
        setStatus(event.payload as GeminiLiveStatus);
        break;

      case 'transcript': {
        const line = event.payload as TranscriptLine;
        setTranscriptLines((prev) => {
          // Replace last partial if exists
          if (line.isPartial && prev.length > 0 && prev[prev.length - 1].role === line.role) {
            return [...prev.slice(0, -1), line];
          }
          // Keep last 20 lines
          return [...prev.slice(-19), line];
        });
        break;
      }

      case 'audio': {
        // Play Gemini's audio response through the speaker
        const audioBuffer = event.payload as ArrayBuffer;
        if (playerRef.current) {
          // Pause mic recording on first audio chunk to prevent feedback
          _pauseRecordingForPlayback();
          playerRef.current.enqueue(audioBuffer);
        }
        break;
      }

      case 'audioFlush' as any: {
        // Gemini finished speaking — flush any buffered audio
        if (playerRef.current) {
          playerRef.current.flush();
        }
        break;
      }

      case 'providers':
        setProviders(event.payload as RankedProviderResult[]);
        setAgentSteps([]);
        break;

      case 'bookingSuccess':
        setBookingSuccess(event.payload as BookingSuccessData);
        break;

      case 'agentSteps':
        setAgentSteps(event.payload as AgentStep[]);
        break;

      case 'error':
        setErrorMessage(event.payload as string);
        setStatus('error');
        break;
    }
  }, []);

  // ── Audio playback management ─────────────────────────────────────────────

  /**
   * Pause mic recording while Gemini's audio plays back,
   * to prevent echo/feedback. Resume when playback finishes.
   */
  const _pauseRecordingForPlayback = useCallback(async () => {
    // On iOS, we need to switch audio mode to allow playback
    // Recording and playback can conflict on iOS
    if (Platform.OS === 'ios' && recorderRef.current) {
      try {
        await recorderRef.current.stop();
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
        });
      } catch {
        // Non-critical
      }
    }
  }, []);

  const _resumeRecordingAfterPlayback = useCallback(async () => {
    if (Platform.OS === 'ios' && sessionRef.current && !isMutedRef.current) {
      try {
        await _startMicStream();
      } catch {
        // Non-critical
      }
    }
  }, []);

  // ── Mic recording & streaming ─────────────────────────────────────────────

  /**
   * Start the PcmRecorder which captures mic audio in ~250ms chunks
   * and sends each chunk as base64 PCM to Gemini via WebSocket.
   */
  const _startMicStream = async () => {
    try {
      // Stop any existing recorder
      if (recorderRef.current) {
        await recorderRef.current.stop();
      }

      const recorder = new PcmRecorder({
        onChunk: (base64Audio: string, mimeType: string) => {
          // Send audio chunk to Gemini Live API with correct MIME type
          if (!isMutedRef.current && sessionRef.current) {
            sessionRef.current.sendAudioChunk(base64Audio, mimeType);
          } else {
            console.log(`[useGeminiLive] 🔇 Chunk dropped: muted=${isMutedRef.current} session=${!!sessionRef.current}`);
          }
        },
        onMeterLevel: (level: number) => {
          // Update waveform with real mic levels
          if (!isMutedRef.current) {
            setAudioLevels(Array.from({ length: 20 }, (_, i) => {
              const wave = Math.sin((i / 20) * Math.PI);
              return Math.max(0.05, level * wave + Math.random() * 0.08);
            }));
          }
        },
        chunkIntervalMs: 250,
      });

      await recorder.start();
      recorderRef.current = recorder;
      console.log('[useGeminiLive] Mic streaming started — audio chunks being sent to Gemini');
    } catch (e) {
      console.warn('[useGeminiLive] Mic start error:', e);
      setErrorMessage((e as Error).message);
    }
  };

  const _stopMicStream = async () => {
    if (recorderRef.current) {
      try {
        await recorderRef.current.stop();
        recorderRef.current = null;
      } catch {
        // Ignore stop errors
      }
    }
  };

  // ── Public API ────────────────────────────────────────────────────────────

  const connect = useCallback(async (userLocation?: { lat: number; lng: number }) => {
    setStatus('connecting');
    setProviders(null);
    setBookingSuccess(null);
    setAgentSteps([]);
    setTranscriptLines([]);
    setErrorMessage(null);

    // Create the audio player for Gemini responses
    const player = new AudioPlayer({
      sampleRate: 24000, // Gemini outputs 24kHz audio
      onPlaybackStart: () => {
        // Playback started
      },
      onPlaybackEnd: () => {
        // All queued audio finished — resume mic recording
        _resumeRecordingAfterPlayback();
      },
    });
    playerRef.current = player;

    // Configure audio mode for playback (required on Android especially)
    await player.configure();
    console.log('[useGeminiLive] 🔊 AudioPlayer configured for playback');

    const session = createGeminiLiveSession();
    sessionRef.current = session;

    // Subscribe to events
    unsubRef.current = session.on(handleEvent);

    try {
      console.log('[useGeminiLive] 🚀 Calling session.connect()...');
      await session.connect(userLocation);
      console.log('[useGeminiLive] ✅ Session connected');

      // Delay mic start so Gemini has time to generate its greeting.
      // Both platforms can send raw PCM when native module is available:
      //   iOS: expo-av WAV recording → strip header → raw PCM
      //   Android: react-native-live-audio-stream → raw PCM directly
      // Falls back to text-only when native module isn't available (Expo Go).
      setTimeout(async () => {
        try {
          console.log(`[useGeminiLive] 🎤 Starting mic stream (${Platform.OS})...`);
          await _startMicStream();
          console.log('[useGeminiLive] ✅ Mic stream started — voice input active');
        } catch (e) {
          const msg = (e as Error).message;
          console.warn('[useGeminiLive] ⚠️ Mic start failed:', msg);
          // Don't show as error — just inform user they can type
          if (msg.includes('development build') || msg.includes('init')) {
            setTranscriptLines(prev => [...prev, {
              role: 'system' as any,
              text: '🎤 Voice input not available in Expo Go. Type your request below!',
              timestamp: new Date(),
            }]);
          }
        }
      }, 2000);
    } catch (e) {
      console.error('[useGeminiLive] ❌ Connect error:', (e as Error).message);
      setErrorMessage((e as Error).message);
    }
  }, [handleEvent, _resumeRecordingAfterPlayback]);

  const disconnect = useCallback(() => {
    _stopMicStream();

    if (playerRef.current) {
      playerRef.current.stop();
      playerRef.current = null;
    }

    if (unsubRef.current) { unsubRef.current(); unsubRef.current = null; }
    if (sessionRef.current) { sessionRef.current.disconnect(); sessionRef.current = null; }

    setStatus('ended');
  }, []);

  const toggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    isMutedRef.current = next;
    sessionRef.current?.setMuted(next);

    if (next) {
      // Muted — stop sending audio but keep recorder alive for quick unmute
      setAudioLevels(Array(20).fill(0.08));
    }
  }, [isMuted]);

  const sendTextTurn = useCallback((text: string) => {
    sessionRef.current?.sendTextTurn(text);
  }, []);

  const clearProviders = useCallback(() => {
    setProviders(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      _stopMicStream();
      if (playerRef.current) {
        playerRef.current.stop();
        playerRef.current = null;
      }
      if (unsubRef.current) { unsubRef.current(); unsubRef.current = null; }
      if (sessionRef.current) { sessionRef.current.disconnect(); sessionRef.current = null; }
    };
  }, []);

  return {
    status,
    connect,
    disconnect,
    isMuted,
    toggleMute,
    providers,
    bookingSuccess,
    agentSteps,
    transcriptLines,
    sendTextTurn,
    clearProviders,
    audioLevels,
    isGeminiSpeaking,
    isUserSpeaking,
    errorMessage,
  };
}
