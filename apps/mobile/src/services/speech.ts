/**
 * services/speech.ts — Speech-to-text via Groq Whisper (Edge Function)
 *
 * Records audio with expo-av, converts to base64,
 * sends to the speech-to-text Edge Function for transcription.
 *
 * Compatible with Expo Go — no native modules needed.
 */

import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../lib/supabase';

export interface TranscriptionResult {
  transcript: string;
  language: string;
  duration_ms: number;
  error?: string;
}

/**
 * Transcribe an audio file recorded with expo-av.
 *
 * @param audioUri - Local file URI from expo-av Recording (e.g. file:///...)
 * @param language - Optional ISO language code ('ur' for Urdu, 'en' for English, or omit for auto)
 * @returns Transcription result with transcript text
 */
export async function transcribeAudio(
  audioUri: string,
  language?: string,
): Promise<TranscriptionResult> {
  try {
    console.log('[Speech] Reading audio file:', audioUri);

    // Read the audio file as base64
    const base64 = await FileSystem.readAsStringAsync(audioUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    if (!base64 || base64.length < 100) {
      return { transcript: '', language: 'unknown', duration_ms: 0, error: 'Audio too short or empty.' };
    }

    console.log(`[Speech] Audio file size: ${Math.round(base64.length / 1024)}KB base64`);

    // Determine mime type from URI extension
    const ext = audioUri.split('.').pop()?.toLowerCase() || 'm4a';
    const mimeMap: Record<string, string> = {
      'm4a': 'audio/m4a',
      'mp4': 'audio/mp4',
      'mp3': 'audio/mpeg',
      'wav': 'audio/wav',
      'webm': 'audio/webm',
      'caf': 'audio/x-caf',
      '3gp': 'audio/3gpp',
    };
    const mimeType = mimeMap[ext] || 'audio/m4a';

    console.log(`[Speech] Sending to Groq Whisper (${mimeType})...`);

    const startTime = Date.now();

    const { data, error } = await supabase.functions.invoke('speech-to-text', {
      body: {
        audioBase64: base64,
        mimeType,
        language,
      },
    });

    const elapsed = Date.now() - startTime;

    if (error) {
      console.warn('[Speech] Edge function error:', error.message);
      return {
        transcript: '',
        language: 'unknown',
        duration_ms: elapsed,
        error: `Transcription failed: ${error.message}`,
      };
    }

    if (data?.transcript) {
      console.log(`[Speech] ✅ Transcript (${data.duration_ms}ms): "${data.transcript.substring(0, 80)}..."`);
      return {
        transcript: data.transcript,
        language: data.language || 'auto',
        duration_ms: data.duration_ms || elapsed,
      };
    }

    return {
      transcript: '',
      language: 'unknown',
      duration_ms: elapsed,
      error: data?.error || 'No transcript returned.',
    };
  } catch (e: any) {
    console.error('[Speech] Exception:', e.message);
    return {
      transcript: '',
      language: 'unknown',
      duration_ms: 0,
      error: `Speech service error: ${e.message}`,
    };
  }
}
