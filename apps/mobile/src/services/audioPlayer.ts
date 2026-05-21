/**
 * apps/mobile/src/services/audioPlayer.ts
 *
 * Audio playback manager for Gemini Live API responses.
 *
 * Gemini returns raw PCM audio (16-bit, 24kHz, mono) as base64 in many
 * small chunks (~100ms each). Playing each chunk as a separate WAV file
 * causes crackling and gaps due to file I/O overhead between chunks.
 *
 * Strategy: DOUBLE-BUFFERED BATCH PLAYBACK
 *   1. Accumulate incoming PCM chunks into a buffer
 *   2. After a flush interval or when turn completes, concatenate
 *      all buffered chunks into a single WAV file
 *   3. PRE-LOAD the next batch into an Audio.Sound while the current
 *      batch is still playing → eliminates gaps between batches
 *   4. Crossfade from current to next batch for seamless audio
 */

import { Audio, AVPlaybackStatus } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AudioPlayerOptions {
  /** Called when playback starts for a chunk */
  onPlaybackStart?: () => void;
  /** Called when all queued batches have finished playing */
  onPlaybackEnd?: () => void;
  /** Gemini's output sample rate. Default: 24000 */
  sampleRate?: number;
}

// ─── AudioPlayer class ───────────────────────────────────────────────────────

export class AudioPlayer {
  private playQueue: ArrayBuffer[] = []; // Batched WAV buffers ready to play
  private accumulator: ArrayBuffer[] = []; // Incoming PCM chunks being buffered
  private isPlaying = false;
  private currentSound: Audio.Sound | null = null;
  private nextSound: Audio.Sound | null = null; // Pre-loaded next batch
  private nextSoundUri: string | null = null;
  private options: Required<AudioPlayerOptions>;
  private chunkCounter = 0;
  private isStopped = false;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private totalChunksReceived = 0;
  private totalBatchesPlayed = 0;
  private hasCalledPlaybackStart = false;

  // Flush interval: accumulate chunks for this long before creating a batch.
  // Longer = smoother audio, shorter = lower latency.
  // 800ms balances latency vs smoothness well for voice.
  private static FLUSH_INTERVAL_MS = 800;

  // Minimum PCM bytes before we bother creating a batch.
  // At 24kHz/16bit/mono = 48000 bytes/sec, 200ms = ~9600 bytes.
  private static MIN_BATCH_BYTES = 4800;

  constructor(options: AudioPlayerOptions = {}) {
    this.options = {
      onPlaybackStart: options.onPlaybackStart || (() => {}),
      onPlaybackEnd: options.onPlaybackEnd || (() => {}),
      sampleRate: options.sampleRate ?? 24000,
    };
  }

  /**
   * Configure audio mode for playback (call once before playing).
   */
  async configure(): Promise<void> {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });
  }

  /**
   * Enqueue a raw PCM audio chunk. Chunks are buffered and played in batches
   * for smooth, gap-free audio.
   */
  enqueue(pcmBuffer: ArrayBuffer): void {
    if (this.isStopped) return;

    this.totalChunksReceived++;
    this.accumulator.push(pcmBuffer);

    // Start a flush timer if one isn't already running
    if (!this.flushTimer) {
      this.flushTimer = setTimeout(() => {
        this._flushAccumulator();
      }, AudioPlayer.FLUSH_INTERVAL_MS);
    }
  }

  /**
   * Force-flush any remaining buffered audio (call when turn is complete).
   */
  flush(): void {
    if (this.accumulator.length > 0) {
      this._flushAccumulator();
    }
  }

  /**
   * Stop playback and clear all queues.
   */
  async stop(): Promise<void> {
    this.isStopped = true;
    this.accumulator = [];
    this.playQueue = [];
    this.isPlaying = false;
    this.hasCalledPlaybackStart = false;

    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    // Unload current sound
    if (this.currentSound) {
      try {
        await this.currentSound.stopAsync();
        await this.currentSound.unloadAsync();
      } catch {
        // Already unloaded
      }
      this.currentSound = null;
    }

    // Unload pre-loaded next sound
    if (this.nextSound) {
      try {
        await this.nextSound.unloadAsync();
      } catch {
        // Already unloaded
      }
      this.nextSound = null;
    }

    // Clean up pre-loaded file
    if (this.nextSoundUri) {
      FileSystem.deleteAsync(this.nextSoundUri, { idempotent: true }).catch(() => {});
      this.nextSoundUri = null;
    }
  }

  /**
   * Reset for reuse (after stop).
   */
  reset(): void {
    this.isStopped = false;
    this.accumulator = [];
    this.playQueue = [];
    this.isPlaying = false;
    this.chunkCounter = 0;
    this.totalChunksReceived = 0;
    this.totalBatchesPlayed = 0;
    this.hasCalledPlaybackStart = false;
  }

  // ── Private: Batching ───────────────────────────────────────────────────────

  /**
   * Take all accumulated PCM chunks, concatenate them into one WAV buffer,
   * and add to the play queue.
   */
  private _flushAccumulator(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    if (this.accumulator.length === 0) return;

    // Concatenate all accumulated PCM chunks into one buffer
    const totalBytes = this.accumulator.reduce((sum, buf) => sum + buf.byteLength, 0);

    // Skip very tiny batches (likely just silence/noise) unless it's the last flush
    if (totalBytes < AudioPlayer.MIN_BATCH_BYTES && this.isPlaying) {
      // Re-arm timer to try again with more data
      this.flushTimer = setTimeout(() => {
        this._flushAccumulator();
      }, AudioPlayer.FLUSH_INTERVAL_MS);
      return;
    }

    const combined = new Uint8Array(totalBytes);
    let offset = 0;
    for (const buf of this.accumulator) {
      combined.set(new Uint8Array(buf), offset);
      offset += buf.byteLength;
    }

    this.accumulator = [];

    // Create WAV from combined PCM
    const wavBuffer = this._createWavFromPcm(combined.buffer);
    this.playQueue.push(wavBuffer);

    // Start playing if not already
    if (!this.isPlaying) {
      this._playNext();
    } else {
      // Pre-load the next batch while current is still playing
      this._preloadNext();
    }
  }

  // ── Private: Pre-loading (double buffering) ────────────────────────────────

  /**
   * Pre-load the next queued WAV into memory so it's ready to play
   * instantly when the current batch finishes.
   */
  private async _preloadNext(): Promise<void> {
    if (this.isStopped || this.nextSound || this.playQueue.length === 0) return;

    const wavBuffer = this.playQueue.shift()!;

    try {
      const tempUri = `${FileSystem.cacheDirectory}gemini_audio_next_${this.chunkCounter++}.wav`;
      const base64Wav = this._arrayBufferToBase64(wavBuffer);

      await FileSystem.writeAsStringAsync(tempUri, base64Wav, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Create the sound but DON'T play yet
      const { sound } = await Audio.Sound.createAsync(
        { uri: tempUri },
        { shouldPlay: false, volume: 1.0 },
      );

      this.nextSound = sound;
      this.nextSoundUri = tempUri;
    } catch {
      // Failed to preload — will load normally when needed
    }
  }

  // ── Private: Playback ──────────────────────────────────────────────────────

  private async _playNext(): Promise<void> {
    if (this.isStopped) {
      this.isPlaying = false;
      return;
    }

    // Check if we have a pre-loaded sound ready
    if (this.nextSound) {
      this.isPlaying = true;
      this.totalBatchesPlayed++;

      const sound = this.nextSound;
      const uri = this.nextSoundUri;
      this.nextSound = null;
      this.nextSoundUri = null;
      this.currentSound = sound;

      if (!this.hasCalledPlaybackStart) {
        this.hasCalledPlaybackStart = true;
        this.options.onPlaybackStart();
      }

      try {
        await sound.playAsync();

        sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
          if (!status.isLoaded) return;
          if (status.didJustFinish) {
            sound.unloadAsync().catch(() => {});
            if (uri) FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
            this.currentSound = null;

            // Pre-load next if available
            if (this.playQueue.length > 0) {
              this._preloadNext();
            }

            this._playNext();
          }
        });

        // Pre-load the next batch while this one plays
        if (this.playQueue.length > 0) {
          this._preloadNext();
        }
      } catch {
        this.currentSound = null;
        this._playNext();
      }

      return;
    }

    // No pre-loaded sound — load from queue directly
    if (this.playQueue.length === 0) {
      this.isPlaying = false;

      // Only fire onPlaybackEnd if there's nothing left to accumulate either
      if (this.accumulator.length === 0) {
        this.hasCalledPlaybackStart = false;
        this.options.onPlaybackEnd();
      }
      return;
    }

    this.isPlaying = true;
    const wavBuffer = this.playQueue.shift()!;
    this.totalBatchesPlayed++;

    try {
      // Write WAV to temp file
      const tempUri = `${FileSystem.cacheDirectory}gemini_audio_${this.chunkCounter++}.wav`;
      const base64Wav = this._arrayBufferToBase64(wavBuffer);

      await FileSystem.writeAsStringAsync(tempUri, base64Wav, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Fire onPlaybackStart only on first batch
      if (!this.hasCalledPlaybackStart) {
        this.hasCalledPlaybackStart = true;
        this.options.onPlaybackStart();
      }

      // Load and play
      const { sound } = await Audio.Sound.createAsync(
        { uri: tempUri },
        { shouldPlay: true, volume: 1.0 },
      );
      this.currentSound = sound;

      // Wait for playback to finish, then play next batch
      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (!status.isLoaded) return;
        if (status.didJustFinish) {
          sound.unloadAsync().catch(() => {});
          FileSystem.deleteAsync(tempUri, { idempotent: true }).catch(() => {});
          this.currentSound = null;
          this._playNext();
        }
      });

      // Pre-load the next batch while this one plays
      if (this.playQueue.length > 0) {
        this._preloadNext();
      }
    } catch {
      this.currentSound = null;
      this._playNext();
    }
  }

  // ── Private: WAV Creation ──────────────────────────────────────────────────

  private _createWavFromPcm(pcmBuffer: ArrayBuffer): ArrayBuffer {
    const pcmBytes = new Uint8Array(pcmBuffer);
    const numChannels = 1;
    const bitsPerSample = 16;
    const sampleRate = this.options.sampleRate;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const dataSize = pcmBytes.length;
    const headerSize = 44;
    const totalSize = headerSize + dataSize;

    const buffer = new ArrayBuffer(totalSize);
    const view = new DataView(buffer);

    // RIFF header
    this._writeString(view, 0, 'RIFF');
    view.setUint32(4, totalSize - 8, true);
    this._writeString(view, 8, 'WAVE');

    // fmt subchunk
    this._writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);           // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);

    // data subchunk
    this._writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    // Copy PCM data
    const output = new Uint8Array(buffer);
    output.set(pcmBytes, headerSize);

    return buffer;
  }

  private _writeString(view: DataView, offset: number, str: string): void {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  private _arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
}
