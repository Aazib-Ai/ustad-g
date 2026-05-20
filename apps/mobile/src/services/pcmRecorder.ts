/**
 * apps/mobile/src/services/pcmRecorder.ts
 *
 * Real-time audio chunk recorder for Gemini Live API streaming.
 *
 * Platform handling:
 *   - Android: Uses `react-native-live-audio-stream` which provides RAW PCM
 *     data directly from AudioRecord. Sends as `audio/pcm;rate=16000`.
 *   - iOS: Uses expo-av Recording with LPCM → strips 44-byte WAV header →
 *     sends raw PCM with `audio/pcm;rate=16000`.
 *
 * Both platforms now send proper raw PCM that Gemini Live API accepts.
 */

import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

// Dynamic import — react-native-live-audio-stream is a native module
// that only works in development builds, NOT in Expo Go.
let LiveAudioStream: any = null;
try {
  LiveAudioStream = require('react-native-live-audio-stream').default;
} catch {
  // Not available (Expo Go) — will fall back to text-only mode
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PcmRecorderOptions {
  /**
   * Called with base64-encoded audio data.
   * @param base64Audio - The base64 PCM audio data
   * @param mimeType - Always 'audio/pcm;rate=16000' (raw PCM on both platforms)
   */
  onChunk: (base64Audio: string, mimeType: string) => void;
  /** Called with normalized amplitude 0–1 for waveform visuals */
  onMeterLevel?: (level: number) => void;
  /** Interval between chunks in ms (iOS only). Default: 250 */
  chunkIntervalMs?: number;
}

// ─── Recording config for iOS (expo-av) ──────────────────────────────────────

const IOS_RECORDING_OPTIONS: Audio.RecordingOptions = {
  android: { extension: '.m4a', outputFormat: 2, audioEncoder: 3, sampleRate: 16000, numberOfChannels: 1, bitRate: 128000 },
  ios: {
    extension: '.wav',
    outputFormat: Audio.IOSOutputFormat.LINEARPCM,
    audioQuality: Audio.IOSAudioQuality.HIGH,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {},
};

const WAV_HEADER_SIZE = 44;

// ─── PcmRecorder class ───────────────────────────────────────────────────────

export class PcmRecorder {
  private recording: Audio.Recording | null = null;
  private isRunning = false;
  private options: Required<PcmRecorderOptions>;
  private loopTimer: ReturnType<typeof setTimeout> | null = null;
  private isIOS = Platform.OS === 'ios';
  private chunkCount = 0;

  constructor(options: PcmRecorderOptions) {
    this.options = {
      onChunk: options.onChunk,
      onMeterLevel: options.onMeterLevel || (() => {}),
      chunkIntervalMs: options.chunkIntervalMs ?? 250,
    };
  }

  /**
   * Start recording — dispatches to platform-specific implementation.
   */
  async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    this.chunkCount = 0;

    if (this.isIOS) {
      await this._startIOS();
    } else {
      await this._startAndroid();
    }
  }

  /**
   * Stop recording and clean up.
   */
  async stop(): Promise<void> {
    this.isRunning = false;

    if (this.isIOS) {
      await this._stopIOS();
    } else {
      this._stopAndroid();
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ANDROID — react-native-live-audio-stream (raw PCM directly from AudioRecord)
  // ═══════════════════════════════════════════════════════════════════════════

  private async _startAndroid(): Promise<void> {
    // Check if native module is available (not in Expo Go)
    if (!LiveAudioStream) {
      console.warn('[PcmRecorder] ⚠️ react-native-live-audio-stream not available (Expo Go).');
      console.warn('[PcmRecorder] 💡 Voice input requires a development build. Using text input.');
      throw new Error('Voice input requires a development build (not Expo Go). Use the text input below.');
    }

    // Request mic permission (needed for AudioRecord on Android)
    const { status } = await Audio.requestPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Microphone permission is required for voice calls');
    }

    console.log('[PcmRecorder] 🤖 Android: Starting LiveAudioStream (raw PCM)...');

    // Initialize with PCM config matching Gemini's requirements
    LiveAudioStream.init({
      sampleRate: 16000,     // 16kHz — Gemini Live input rate
      channels: 1,           // Mono
      bitsPerSample: 16,     // 16-bit
      audioSource: 6,        // VOICE_RECOGNITION (better for speech, less noise)
      bufferSize: 4096,      // ~256ms at 16kHz/16bit/mono
      wavFile: 'live_audio.wav', // Required by native module (temp file for internal buffer)
    });

    // Subscribe to audio data events
    LiveAudioStream.on('data', (base64PCM: string) => {
      if (!this.isRunning) return;

      this.chunkCount++;

      // Calculate approximate level for waveform visualization
      try {
        const decoded = atob(base64PCM);
        let sumSquares = 0;
        const sampleCount = Math.min(decoded.length / 2, 100); // Sample first 100
        for (let i = 0; i < sampleCount; i++) {
          const lo = decoded.charCodeAt(i * 2);
          const hi = decoded.charCodeAt(i * 2 + 1);
          const sample = (hi << 8) | lo;
          const signed = sample > 32767 ? sample - 65536 : sample;
          sumSquares += signed * signed;
        }
        const rms = Math.sqrt(sumSquares / sampleCount);
        const level = Math.min(1, rms / 8000); // Normalize
        this.options.onMeterLevel(level);
      } catch {
        this.options.onMeterLevel(0.1);
      }

      // Log first 3 chunks and then every 50th
      if (this.chunkCount <= 3 || this.chunkCount % 50 === 0) {
        console.log(`[PcmRecorder] 🤖 PCM chunk #${this.chunkCount}: ${base64PCM.length} chars, mime: audio/pcm;rate=16000`);
      }

      this.options.onChunk(base64PCM, 'audio/pcm;rate=16000');
    });

    // Start streaming
    LiveAudioStream.start();
    console.log('[PcmRecorder] ✅ Android LiveAudioStream started — raw PCM @ 16kHz/16bit/mono');
  }

  private _stopAndroid(): void {
    try {
      LiveAudioStream.stop();
      console.log(`[PcmRecorder] 🛑 Android LiveAudioStream stopped — ${this.chunkCount} chunks sent`);
    } catch (e) {
      console.warn('[PcmRecorder] Stop error:', e);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // iOS — expo-av Recording (WAV → strip header → raw PCM)
  // ═══════════════════════════════════════════════════════════════════════════

  private async _startIOS(): Promise<void> {
    console.log('[PcmRecorder] 🍎 iOS: Starting expo-av WAV recording loop...');

    // Request mic permission
    const { status } = await Audio.requestPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Microphone permission is required for voice calls');
    }

    // Configure audio mode for recording
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
    });

    this._runIOSLoop();
  }

  private async _stopIOS(): Promise<void> {
    if (this.loopTimer) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }

    if (this.recording) {
      try {
        const recStatus = await this.recording.getStatusAsync();
        if (recStatus.isRecording) {
          await this.recording.stopAndUnloadAsync();
        }
      } catch {
        // Already stopped
      }
      this.recording = null;
    }

    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    } catch {
      // Non-critical
    }

    console.log(`[PcmRecorder] 🛑 iOS recording stopped — ${this.chunkCount} chunks sent`);
  }

  /**
   * iOS recording loop: record → stop → read → strip header → send → repeat
   */
  private async _runIOSLoop() {
    while (this.isRunning) {
      try {
        // 1. Create and start recording
        const { recording } = await Audio.Recording.createAsync(
          IOS_RECORDING_OPTIONS,
          (status) => {
            if (status.isRecording && status.metering != null) {
              const normalized = Math.max(0, Math.min(1, (status.metering + 60) / 60));
              this.options.onMeterLevel(normalized);
            }
          },
          100,
        );
        this.recording = recording;

        // 2. Record for chunkIntervalMs
        await this._sleep(this.options.chunkIntervalMs);

        if (!this.isRunning) {
          try { await recording.stopAndUnloadAsync(); } catch {}
          break;
        }

        // 3. Stop and read
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        this.recording = null;

        if (!uri) continue;

        const base64Data = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        // 4. Strip WAV header → raw PCM
        const audioData = this._stripWavHeader(base64Data);
        this.chunkCount++;

        if (audioData && audioData.length > 0) {
          if (this.chunkCount <= 3 || this.chunkCount % 50 === 0) {
            console.log(`[PcmRecorder] 🍎 PCM chunk #${this.chunkCount}: ${audioData.length} chars`);
          }
          this.options.onChunk(audioData, 'audio/pcm;rate=16000');
        }

        // 5. Clean up temp file
        try { await FileSystem.deleteAsync(uri, { idempotent: true }); } catch {}

      } catch (err) {
        console.warn('[PcmRecorder] ❌ iOS loop error:', (err as Error).message);
        await this._sleep(200);
      }
    }
  }

  // ─── Utilities ──────────────────────────────────────────────────────────────

  private _stripWavHeader(base64Wav: string): string {
    try {
      const binaryStr = atob(base64Wav);
      if (binaryStr.length <= WAV_HEADER_SIZE) return '';
      return btoa(binaryStr.substring(WAV_HEADER_SIZE));
    } catch {
      return base64Wav;
    }
  }

  private _sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.loopTimer = setTimeout(resolve, ms);
    });
  }
}
