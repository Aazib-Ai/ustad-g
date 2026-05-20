/**
 * VoiceAgentScreen — Voice-based service request interface.
 *
 * Full-screen modal with microphone animation.
 * Uses expo-av for recording + Groq Whisper (via Edge Function) for transcription.
 * Supports Urdu, English, and Roman Urdu.
 */

import React, { useRef, useState, useEffect } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import { Feather } from '@expo/vector-icons';
import { AppScreen, SecondaryButton } from '../components/ui';
import { colors, radii, shadows, spacing, typography } from '../theme';
import { transcribeAudio } from '../services/speech';

export default function VoiceAgentScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'recording' | 'processing'>('idle');
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const [recordingSecs, setRecordingSecs] = useState(0);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Pulse animation for recording state
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (status === 'recording') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [status]);

  // Spinner rotation for processing
  const spinAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (status === 'processing') {
      Animated.loop(
        Animated.timing(spinAnim, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true }),
      ).start();
    } else {
      spinAnim.stopAnimation();
      spinAnim.setValue(0);
    }
  }, [status]);

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const startRecording = async () => {
    try {
      setError('');
      setTranscript('');
      const { status: perm } = await Audio.requestPermissionsAsync();
      if (perm !== 'granted') { setError('Microphone permission required.'); return; }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recordingRef.current = recording;
      setStatus('recording');
      setRecordingSecs(0);
      timerRef.current = setInterval(() => setRecordingSecs(s => s + 1), 1000);
    } catch (e: any) {
      setError('Could not start recording: ' + e.message);
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setStatus('processing');

    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

      if (!uri) {
        setError('No audio recorded.');
        setStatus('idle');
        return;
      }

      const result = await transcribeAudio(uri);

      if (result.error || !result.transcript) {
        setError(result.error || 'No speech detected. Try again.');
        setStatus('idle');
        return;
      }

      setTranscript(result.transcript);
      setStatus('idle');
    } catch (e: any) {
      setError('Transcription failed: ' + e.message);
      setStatus('idle');
    }
  };

  const toggleRecording = () => {
    if (status === 'recording') {
      stopRecording();
    } else if (status === 'idle') {
      startRecording();
    }
  };

  const fmt = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <AppScreen padded={true}>
      <View style={styles.container}>
        {/* Close button */}
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Feather name="x" size={22} color={colors.textSecondary} />
        </Pressable>

        {/* Title */}
        <Text style={styles.title}>Voice Assistant</Text>
        <Text style={styles.subtitle}>
          {status === 'recording'
            ? '🎙️ Listening...'
            : status === 'processing'
              ? '⏳ Transcribing your voice...'
              : 'Tap the mic to start speaking'}
        </Text>

        {/* Mic Button */}
        <View style={styles.micContainer}>
          {/* Animated rings when recording */}
          {status === 'recording' && (
            <>
              <Animated.View style={[styles.ring, styles.ring1, { transform: [{ scale: pulseAnim }] }]} />
              <Animated.View style={[styles.ring, styles.ring2, {
                transform: [{ scale: Animated.multiply(pulseAnim, 1.05) }]
              }]} />
              <Animated.View style={[styles.ring, styles.ring3, {
                transform: [{ scale: Animated.multiply(pulseAnim, 1.1) }]
              }]} />
            </>
          )}

          <Pressable
            style={[
              styles.micBtn,
              status === 'recording' && styles.micBtnActive,
              status === 'processing' && styles.micBtnProcessing,
            ]}
            onPress={toggleRecording}
            disabled={status === 'processing'}
          >
            {status === 'processing' ? (
              <Animated.View style={{ transform: [{ rotate: spinInterpolate }] }}>
                <Feather name="loader" size={40} color={colors.textSecondary} />
              </Animated.View>
            ) : (
              <Feather
                name={status === 'recording' ? 'square' : 'mic'}
                size={40}
                color={status === 'recording' ? '#EF4444' : colors.accent}
              />
            )}
          </Pressable>
        </View>

        {/* Timer when recording */}
        {status === 'recording' && (
          <Text style={styles.timer}>{fmt(recordingSecs)}</Text>
        )}

        {/* Error */}
        {!!error && (
          <View style={styles.errorCard}>
            <Feather name="alert-circle" size={16} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Transcript */}
        {transcript ? (
          <View style={[styles.transcriptCard, shadows.md]}>
            <Text style={styles.transcriptLabel}>You said:</Text>
            <Text style={styles.transcriptText}>"{transcript}"</Text>
            <SecondaryButton
              title="Send to AI Agent →"
              accent
              onPress={() => {
                // Navigate to AI chat with the transcript pre-filled
                router.back();
                setTimeout(() => {
                  router.push({
                    pathname: '/(tabs)/assistant',
                    params: { voiceInput: transcript },
                  } as any);
                }, 300);
              }}
              style={styles.findBtn}
            />
          </View>
        ) : status === 'idle' && !error ? (
          <Text style={styles.hint}>
            Speak in English, Urdu, or Roman Urdu.{'\n'}
            Example: "Mujhe electrician chahiye Gulberg mein"
          </Text>
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: spacing.lg,
    right: 0,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    marginBottom: spacing.xxxl,
    fontWeight: '500',
  },
  micContainer: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  micBtn: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.border,
    ...shadows.lg,
    zIndex: 10,
  },
  micBtnActive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  micBtnProcessing: {
    backgroundColor: colors.background,
    borderColor: colors.textTertiary,
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 1000,
  },
  ring1: {
    width: 160, height: 160, borderRadius: 80,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  ring2: {
    width: 200, height: 200, borderRadius: 100,
    borderColor: 'rgba(239, 68, 68, 0.15)',
  },
  ring3: {
    width: 240, height: 240, borderRadius: 120,
    borderColor: 'rgba(239, 68, 68, 0.08)',
  },
  timer: {
    fontSize: 32,
    fontWeight: '800',
    color: '#EF4444',
    fontVariant: ['tabular-nums'],
    marginBottom: spacing.xl,
    letterSpacing: 2,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: spacing.md,
    marginBottom: spacing.lg,
    width: '100%',
  },
  errorText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: '#EF4444',
    fontWeight: '600',
  },
  transcriptCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  transcriptLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    fontWeight: '600',
  },
  transcriptText: {
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    fontStyle: 'italic',
    lineHeight: 26,
  },
  findBtn: { width: '100%' },
  hint: {
    fontSize: typography.sizes.sm,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
  },
});
