/**
 * apps/mobile/src/hooks/useGeminiLive.ts
 *
 * React hook wrapping the GeminiLiveSession service.
 * Manages all state for the GeminiVoiceOverlay screen.
 *
 * Handles:
 *  - Session lifecycle (connect / disconnect)
 *  - Mic audio capture via expo-av
 *  - Real-time audio playback
 *  - UI state: providers, bookingConfirm, bookingSuccess, agentSteps, transcript
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Audio } from 'expo-av';
import { createGeminiLiveSession, GeminiLiveSession } from '../services/geminiLive';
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
  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const audioLevelTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  const isGeminiSpeaking = status === 'gemini_speaking';
  const isUserSpeaking = status === 'user_speaking';

  // ── Animate audio levels (random sim when speaking, idle when not) ────────
  useEffect(() => {
    if (audioLevelTimerRef.current) clearInterval(audioLevelTimerRef.current);

    if (isGeminiSpeaking || isUserSpeaking) {
      audioLevelTimerRef.current = setInterval(() => {
        setAudioLevels(Array.from({ length: 20 }, () => {
          const base = isGeminiSpeaking ? 0.4 : 0.3;
          return Math.max(0.05, Math.min(1, base + (Math.random() - 0.5) * 0.7));
        }));
      }, 80);
    } else {
      setAudioLevels(Array(20).fill(0.08));
    }

    return () => {
      if (audioLevelTimerRef.current) clearInterval(audioLevelTimerRef.current);
    };
  }, [isGeminiSpeaking, isUserSpeaking]);

  // ── Handle session events ─────────────────────────────────────────────────

  const handleEvent = useCallback((event: GeminiLiveEvent) => {
    switch (event.type) {
      case 'status':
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

      case 'audio':
        _playAudioChunk(event.payload as ArrayBuffer);
        break;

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

  // ── Audio playback ────────────────────────────────────────────────────────

  const _playAudioChunk = async (buffer: ArrayBuffer) => {
    try {
      // Convert ArrayBuffer to base64 for expo-av
      const bytes = new Uint8Array(buffer);
      let binary = '';
      bytes.forEach((b) => (binary += String.fromCharCode(b)));
      const base64 = btoa(binary);

      // Unload previous sound
      if (soundRef.current) {
        await soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: `data:audio/pcm;base64,${base64}` },
        { shouldPlay: true, volume: 1.0 },
      );
      soundRef.current = sound;
    } catch {
      // Audio playback errors are non-fatal in voice UI
    }
  };

  // ── Mic recording ─────────────────────────────────────────────────────────

  const _startMicStream = async () => {
    try {
      const { status: perm } = await Audio.requestPermissionsAsync();
      if (perm !== 'granted') throw new Error('Microphone permission required');

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      const { recording } = await Audio.Recording.createAsync({
        android: {
          extension: '.wav',
          outputFormat: 2, // MPEG_4
          audioEncoder: 3, // AAC
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: '.wav',
          outputFormat: 'lpcm' as any,
          audioQuality: 127,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {},
      });

      // Stream chunks every 250ms
      recording.setOnRecordingStatusUpdate(async (recStatus) => {
        if (!recStatus.isRecording || !sessionRef.current) return;
        // Note: expo-av doesn't natively support real-time chunk streaming.
        // In production, use a native module for PCM streaming.
        // For demo: we use the recording status to update visual levels only.
        if (recStatus.metering != null) {
          const normalized = Math.max(0, Math.min(1, (recStatus.metering + 60) / 60));
          setAudioLevels(Array.from({ length: 20 }, (_, i) => {
            const wave = Math.sin((i / 20) * Math.PI);
            return Math.max(0.05, normalized * wave + Math.random() * 0.1);
          }));
        }
      });

      recording.setProgressUpdateInterval(100);
      recordingRef.current = recording;
    } catch (e) {
      console.warn('[useGeminiLive] Mic start error:', e);
      setErrorMessage((e as Error).message);
    }
  };

  const _stopMicStream = async () => {
    if (!recordingRef.current) return;
    try {
      await recordingRef.current.stopAndUnloadAsync();
      recordingRef.current = null;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    } catch {
      // Ignore stop errors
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

    const session = createGeminiLiveSession();
    sessionRef.current = session;

    // Subscribe to events
    unsubRef.current = session.on(handleEvent);

    try {
      await session.connect(userLocation);
      // Start mic after connected
      await _startMicStream();
    } catch (e) {
      setErrorMessage((e as Error).message);
    }
  }, [handleEvent]);

  const disconnect = useCallback(() => {
    _stopMicStream();

    if (unsubRef.current) { unsubRef.current(); unsubRef.current = null; }
    if (sessionRef.current) { sessionRef.current.disconnect(); sessionRef.current = null; }
    if (soundRef.current) { soundRef.current.unloadAsync().catch(() => {}); soundRef.current = null; }

    setStatus('ended');
  }, []);

  const toggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    sessionRef.current?.setMuted(next);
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
      disconnect();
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
