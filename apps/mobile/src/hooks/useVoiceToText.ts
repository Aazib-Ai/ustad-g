/**
 * useVoiceToText — Push-to-talk voice input with Gemini transcription
 *
 * Records audio via expo-av, sends to Gemini multimodal API for
 * transcription, returns the text. Works in both Expo Go and dev builds.
 *
 * Flow: Tap mic → record → release → transcribe → return text
 */

import { useState, useRef, useCallback } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import Constants from 'expo-constants';

// ─── Config ──────────────────────────────────────────────────────────────────

const GEMINI_API_KEY =
  Constants.expoConfig?.extra?.EXPO_PUBLIC_GEMINI_API_KEY ||
  process.env.EXPO_PUBLIC_GEMINI_API_KEY ||
  '';

// Use a fast, cheap model for transcription (not the expensive live model)
const TRANSCRIPTION_MODEL = 'gemini-2.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${TRANSCRIPTION_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

// ─── Types ───────────────────────────────────────────────────────────────────

export type VoiceToTextStatus = 'idle' | 'recording' | 'transcribing' | 'error';

export interface UseVoiceToTextReturn {
  /** Current status */
  status: VoiceToTextStatus;
  /** Whether currently recording */
  isRecording: boolean;
  /** Whether transcription is in progress */
  isTranscribing: boolean;
  /** Error message if any */
  error: string | null;
  /** Duration of current recording in seconds */
  recordingDuration: number;
  /** Start recording audio */
  startRecording: () => Promise<void>;
  /** Stop recording and transcribe — returns the transcribed text */
  stopAndTranscribe: () => Promise<string | null>;
  /** Cancel current recording without transcribing */
  cancelRecording: () => Promise<void>;
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useVoiceToText(): UseVoiceToTextReturn {
  const [status, setStatus] = useState<VoiceToTextStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const durationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Start Recording ──────────────────────────────────────────────

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      setRecordingDuration(0);

      // Request permission
      const { status: permStatus } = await Audio.requestPermissionsAsync();
      if (permStatus !== 'granted') {
        throw new Error('Microphone permission required');
      }

      // Set audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Create recording with high quality settings
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync({
        android: {
          extension: '.m4a',
          outputFormat: 2, // MPEG_4
          audioEncoder: 3, // AAC
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: 'aac' as any,
          audioQuality: 127, // MAX
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        web: {
          mimeType: 'audio/webm',
          bitsPerSecond: 128000,
        },
      });

      await recording.startAsync();
      recordingRef.current = recording;
      setStatus('recording');

      // Start duration counter
      const startTime = Date.now();
      durationTimerRef.current = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 500);

      console.log('[VoiceToText] 🎤 Recording started');
    } catch (e) {
      const msg = (e as Error).message;
      console.error('[VoiceToText] ❌ Start error:', msg);
      setError(msg);
      setStatus('error');
    }
  }, []);

  // ── Stop & Transcribe ────────────────────────────────────────────

  const stopAndTranscribe = useCallback(async (): Promise<string | null> => {
    // Clear duration timer
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }

    const recording = recordingRef.current;
    if (!recording) {
      setStatus('idle');
      return null;
    }

    try {
      // Stop recording
      setStatus('transcribing');
      await recording.stopAndUnloadAsync();
      recordingRef.current = null;

      // Reset audio mode
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

      // Get the recorded file URI
      const uri = recording.getURI();
      if (!uri) {
        throw new Error('No recording file found');
      }

      console.log('[VoiceToText] 📁 Recording saved:', uri);

      // Read file as base64
      const base64Audio = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      console.log(`[VoiceToText] 📤 Sending ${Math.round(base64Audio.length / 1024)}KB to Gemini for transcription...`);

      // Send to Gemini for transcription
      const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: 'audio/mp4',
                    data: base64Audio,
                  },
                },
                {
                  text: 'Transcribe this audio exactly as spoken. The audio may be in Urdu, Roman Urdu, or English. Return ONLY the transcription text, nothing else. No quotes, no labels, no explanations.',
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 500,
          },
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini API error: ${response.status} — ${errText.substring(0, 200)}`);
      }

      const result = await response.json();
      const transcription = result?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      if (!transcription) {
        throw new Error('No transcription received');
      }

      console.log(`[VoiceToText] ✅ Transcribed: "${transcription}"`);

      // Clean up temp file
      try {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      } catch {
        // Non-critical
      }

      setStatus('idle');
      return transcription;
    } catch (e) {
      const msg = (e as Error).message;
      console.error('[VoiceToText] ❌ Transcription error:', msg);
      setError(msg);
      setStatus('error');
      // Auto-reset to idle after 3s
      setTimeout(() => setStatus('idle'), 3000);
      return null;
    }
  }, []);

  // ── Cancel Recording ─────────────────────────────────────────────

  const cancelRecording = useCallback(async () => {
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }

    if (recordingRef.current) {
      try {
        await recordingRef.current.stopAndUnloadAsync();
      } catch {
        // Already stopped
      }
      recordingRef.current = null;
    }

    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    setStatus('idle');
    setRecordingDuration(0);
    console.log('[VoiceToText] 🚫 Recording cancelled');
  }, []);

  return {
    status,
    isRecording: status === 'recording',
    isTranscribing: status === 'transcribing',
    error,
    recordingDuration,
    startRecording,
    stopAndTranscribe,
    cancelRecording,
  };
}
